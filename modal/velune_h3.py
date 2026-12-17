"""Velune video backend: FastH3 (4-step distilled MiniMax H3) on one Modal B200.

Deploy:   modal deploy modal/velune_h3.py
Weights:  modal run modal/velune_h3.py::download      (one time, ~150 GB into the Volume)

Web API (served by the `api` function; callers send the X-Velune-Key header):
  POST /generate {"prompt": str, "seconds": 5|10|15}  -> {"id": str}
  GET  /status/{id}                                   -> {"status": "queued"|"running"|"done"|"failed", ...}
The finished mp4 is served by the public `video` function at an unguessable id.

Built with MiniMax H3 — licensed under the MiniMax H3 Community License Agreement.
"""


import os
import time
import uuid

import modal
import modal.experimental

APP_NAME = "velune-h3"
MODEL_REPO = "FastVideo/FastVideo-FastH3-4-step-Preview-v1-VSA-DataFree"
FASTVIDEO_COMMIT = "4c41c999980f4597d768342d5be3dd7dcd5d25b9"

# SHA-256 of the site's API key. The key itself lives only in Vercel (VELUNE_API_KEY).
API_KEY_SHA256 = "fb2360237abb6d39c51cf45a9fa808383300feb5ad8942bd1ffa9386db114558"

MODEL_DIR = "/vol/models/fasth3"
TE_FP8_DIR = "/vol/models/fasth3-te-fp8"  # block-FP8 text encoder: 35.5 GB instead of 66.7 GB
# Precomputed AdaLN modulation for FastH3's fixed 4-step ladder. With it, FastVideo never loads the
# 26 GB of AdaLN projection weights (exact: the modulation is a pure function of the timestep).
ADALN_TABLE = "/vol/models/fasth3-adaln/adaln_table.pt"
OUT_DIR = "/vol/out"

# Legal H3 frame counts are 17n+5 (24 fps).
FRAMES = {5: 124, 10: 243, 15: 345}
# (width, height) per format and quality. HD = 768p short side; Fast = 544p (FastVideo's tested 960x544 shape).
SIZES = {
    ("9:16", "hd"): (768, 1344),
    ("16:9", "hd"): (1344, 768),
    ("9:16", "fast"): (544, 960),
    ("16:9", "fast"): (960, 544),
}
WIDTH, HEIGHT = SIZES[("9:16", "hd")]

volume = modal.Volume.from_name("velune-h3", create_if_missing=True)
jobs = modal.Dict.from_name("velune-h3-jobs", create_if_missing=True)
hf_secret = modal.Secret.from_name("velune-hf", required_keys=[])

gpu_image = (
    modal.Image.from_registry("nvidia/cuda:13.0.1-devel-ubuntu24.04", add_python="3.12")
    .apt_install("git", "ffmpeg", "libgl1", "libglib2.0-0")
    .pip_install("uv")
    .run_commands(
        "git clone https://github.com/hao-ai-lab/FastVideo.git /src/fastvideo",
        f"git -C /src/fastvideo checkout {FASTVIDEO_COMMIT}",
        "cd /src/fastvideo && UV_TORCH_BACKEND=cu130 uv pip install --system "
        "--no-sources-package fastvideo-kernel -e '.[fasth3]'",
        "uv pip install --system hf_transfer 'huggingface_hub>=0.34' 'fastapi[standard]'",
    )
    .env({
        "HF_HOME": "/vol/hf",
        "HF_HUB_ENABLE_HF_TRANSFER": "1",
        "TORCHINDUCTOR_CACHE_DIR": "/vol/cache/inductor",
        "TRITON_CACHE_DIR": "/vol/cache/triton",
        # FP8 GEMM kernels FlashInfer fetches from NVIDIA: keep them in the Volume so they download once, not per video
        "FLASHINFER_WORKSPACE_BASE": "/vol/cache/flashinfer",
        "FLASHINFER_CUBIN_DIR": "/vol/cache/flashinfer/cubins",
        # Same backend switches as FastVideo's basic_fasth3_simplified.py.
        "FASTVIDEO_FA4": "1",
        "FASTVIDEO_MINIMAX_H3_FUSIONS": "all",
        "FASTVIDEO_VSA_PTX_BLACKWELL": "0",
        "FASTVIDEO_STAGE_LOGGING": "1",
    })
)

web_image = modal.Image.debian_slim(python_version="3.12").apt_install("ffmpeg").pip_install("fastapi[standard]")

app = modal.App(APP_NAME)


def _clean_hf_token() -> None:
    if not os.environ.get("HF_TOKEN"):
        os.environ.pop("HF_TOKEN", None)


@app.function(image=gpu_image, volumes={"/vol": volume}, secrets=[hf_secret], cpu=8, memory=16384, timeout=3 * 3600)
def download() -> str:
    """Pull the FastH3 checkpoint (transformer, text encoder, VAEs) into the Volume once."""
    _clean_hf_token()
    from huggingface_hub import snapshot_download

    path = snapshot_download(MODEL_REPO, local_dir=MODEL_DIR)
    volume.commit()
    return path


def _make_streamable(path: str) -> None:
    """Move the mp4 index to the front so phones start playing before the whole file arrives,
    and cap the bitrate so it streams smoothly on mobile data."""
    import subprocess

    tmp = path + ".web.mp4"
    cmd = [
        "ffmpeg", "-y", "-loglevel", "error", "-i", path,
        "-c:v", "libx264", "-preset", "veryfast", "-crf", "22", "-maxrate", "6M", "-bufsize", "12M",
        "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", tmp,
    ]
    try:
        subprocess.run(cmd, check=True, timeout=120)
        os.replace(tmp, path)
    except Exception:
        # fall back to a quick remux so playback still starts early
        try:
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", path, "-c", "copy", "-movflags", "+faststart", tmp],
                           check=True, timeout=60)
            os.replace(tmp, path)
        except Exception:
            pass


@app.function(image=web_image, volumes={"/vol": volume}, cpu=4, memory=4096, timeout=300)
def finish_video(job_id: str, data: bytes | None = None) -> None:
    """CPU-only: save the mp4 handed over by the GPU, make it stream smoothly, then mark the job done."""
    os.makedirs(OUT_DIR, exist_ok=True)
    path = f"{OUT_DIR}/{job_id}.mp4"
    if data:
        with open(path, "wb") as f:
            f.write(data)
    else:
        volume.reload()
    if os.path.exists(path):
        _make_streamable(path)
        volume.commit()
    jobs[job_id] = {**jobs.get(job_id, {}), "status": "done", "finished": time.time()}


def _build_generator(*, use_adaln_table: bool, offload_text_encoder: bool):
    """Same FastH3 setup for the snapshot class and the one-time AdaLN dump."""
    _clean_hf_token()
    # Never download on the GPU: it bills B200 time. Weights come from the Volume only.
    if not (os.path.isdir(MODEL_DIR) and os.listdir(MODEL_DIR)):
        raise RuntimeError(f"Weights missing in {MODEL_DIR}; run the download function first")
    os.environ["HF_HUB_OFFLINE"] = "1"
    # Native Blackwell sparse-attention kernel; FastVideo falls back to Triton by itself if it isn't installed.
    os.environ["FASTVIDEO_VSA_PTX_BLACKWELL"] = "1"
    if use_adaln_table and os.path.exists(ADALN_TABLE):
        os.environ["FASTVIDEO_H3_ADALN_TABLE"] = ADALN_TABLE
        print(f"[velune] AdaLN table found: skipping the 26 GB of AdaLN weights", flush=True)

    from fastvideo import VideoGenerator
    from fastvideo.api import (
        ComponentConfig,
        CompileConfig,
        EngineConfig,
        GeneratorConfig,
        OffloadConfig,
        ParallelismConfig,
        PipelineSelection,
    )

    return VideoGenerator.from_config(
        GeneratorConfig(
            model_path=MODEL_DIR,
            pipeline=PipelineSelection(
                components=ComponentConfig(
                    text_encoder_weights=TE_FP8_DIR if os.path.exists(os.path.join(TE_FP8_DIR, "config.json")) else None
                ),
                experimental={
                    "attention_backend": "VIDEO_SPARSE_ATTN_H3",
                    "VSA_sparsity": 0.9,
                    "VSA_tile_size": 64,
                    "inference_torch_compile": False,
                    "vae_parallel_decode": False,
                },
            ),
            engine=EngineConfig(
                num_gpus=1,
                parallelism=ParallelismConfig(tp_size=1, sp_size=1),
                offload=OffloadConfig(dit=False, dit_layerwise=False, text_encoder=offload_text_encoder, vae=False,
                                      lazy_module_load=False),
                compile=CompileConfig(enabled=False),
            ),
        ))


def _request(prompt: str, seconds: int, out_path: str, seed: int, width: int = WIDTH, height: int = HEIGHT):
    from fastvideo.api import GenerationRequest, OutputConfig, SamplingConfig

    return GenerationRequest(
        prompt=f"integrated_multimodal_description: {prompt}",
        negative_prompt="",
        sampling=SamplingConfig(
            height=height,
            width=width,
            num_frames=FRAMES.get(seconds, FRAMES[10]),
            fps=24,
            num_inference_steps=5,  # five sigma points = four DiT forwards
            guidance_scale=1.0,
            batch_cfg=False,
            seed=seed,
        ),
        output=OutputConfig(output_path=out_path, save_video=True, return_frames=False),
    )


WARMUP_PROMPT = "A calm lake at sunrise, soft mist over the water, birds singing in the distance."


@app.function(image=gpu_image, gpu="B200", cpu=8, memory=196608, volumes={"/vol": volume}, secrets=[hf_secret],
              timeout=40 * 60)
def dump_adaln_table() -> str:
    """One time, on the GPU: record FastH3's AdaLN modulation for its fixed timestep ladder.

    Runs one 5s render with FastVideo's per-timestep AdaLN cache switched on and writes the table to the Volume.
    The timestep set is the same for every prompt, length and resolution, so one render covers all of them.
    """
    if os.path.exists(ADALN_TABLE):
        return "already dumped"
    os.makedirs(os.path.dirname(ADALN_TABLE), exist_ok=True)
    os.environ["FASTVIDEO_H3_ADALN_CACHE"] = "1"
    os.environ["FASTVIDEO_H3_ADALN_DUMP"] = ADALN_TABLE
    generator = _build_generator(use_adaln_table=False, offload_text_encoder=True)
    generator.generate(_request(WARMUP_PROMPT, 5, "/tmp/dump.mp4", seed=1000))
    if not os.path.exists(ADALN_TABLE):
        raise RuntimeError("AdaLN table was not written")
    volume.commit()
    return f"dumped {os.path.getsize(ADALN_TABLE) / 1e6:.1f} MB"


@app.function(image=gpu_image, volumes={"/vol": volume}, cpu=8, memory=98304, timeout=2 * 3600)
def convert_text_encoder() -> str:
    """One time, on CPU: write the FP8 text encoder next to the weights (cheap, no GPU)."""
    import subprocess

    if os.path.exists(os.path.join(TE_FP8_DIR, "config.json")):
        return "already converted"
    subprocess.run(
        [
            "python", "/src/fastvideo/scripts/checkpoint_conversion/quantize_minimax_h3_text_encoder_fp8.py",
            "--source", f"{MODEL_DIR}/text_encoder", "--output", TE_FP8_DIR, "--device", "cpu",
        ],
        check=True,
    )
    volume.commit()
    return "converted"


@app.cls(
    image=gpu_image,
    gpu="B200",
    cpu=8,
    memory=65536,  # model lives on the GPU; RAM only holds the process
    volumes={"/vol": volume},
    secrets=[hf_secret],
    timeout=20 * 60,
    startup_timeout=20 * 60,  # first load reads ~150 GB of weights from the Volume
    scaledown_window=2,  # shut the GPU off right after each video (Modal minimum is 2s)
    max_containers=1,  # one GPU at a time keeps the bill predictable
    # Snapshot the container (GPU memory included) right after the model loads,
    # so later cold starts restore in seconds instead of reloading ~100 GB.
    enable_memory_snapshot=True,
    experimental_options={"enable_gpu_snapshot": True},
)
class FastH3:
    @modal.enter(snap=True)
    def load(self) -> None:
        t0 = time.time()
        print("[velune] loading model (this run builds the snapshot)", flush=True)
        self.generator = _build_generator(use_adaln_table=True, offload_text_encoder=False)
        print(f"[velune] model loaded in {time.time() - t0:.1f}s", flush=True)
        # Warm up once so kernel loading / JIT happens here and lands in the snapshot, not in every video.
        try:
            import gc

            import torch

            t1 = time.time()
            self.generator.generate(_request(WARMUP_PROMPT, 5, "/tmp/warmup.mp4", seed=1000))
            gc.collect()
            torch.cuda.synchronize()
            torch.cuda.empty_cache()  # keep activation memory out of the snapshot
            print(f"[velune] warmup done in {time.time() - t1:.1f}s", flush=True)
        except Exception as exc:  # a failed warmup must never block real videos
            print(f"[velune] warmup skipped: {exc}", flush=True)

    @modal.enter(snap=False)
    def restored(self) -> None:
        print("[velune] container ready (restored from snapshot if no 'loading model' line just above)", flush=True)

    @modal.method()
    def generate(self, job_id: str, prompt: str, seconds: int, width: int = WIDTH, height: int = HEIGHT) -> str:
        jobs[job_id] = {**jobs.get(job_id, {}), "status": "running", "started": time.time()}
        out_path = f"/tmp/{job_id}.mp4"
        seed = int.from_bytes(os.urandom(4), "little") % 2_000_000_000
        result = self.generator.generate(_request(prompt, seconds, out_path, seed, width, height))
        produced = getattr(result, "video_path", None) or out_path
        with open(produced, "rb") as f:
            data = f.read()
        # Saving + re-encoding happen on a cheap CPU container; the B200 is free to shut down right away.
        finish_video.spawn(job_id, data)
        jobs[job_id] = {**jobs.get(job_id, {}), "status": "encoding"}
        # Shut this B200 down as soon as this video is handed off, instead of Modal's ~15-25 s idle wait.
        modal.experimental.stop_fetching_inputs()
        return job_id

    @modal.method()
    def ping(self) -> str:
        """Boots a container once after deploy so the snapshot exists before real users arrive."""
        modal.experimental.stop_fetching_inputs()
        return "ok"

    # No @modal.exit cleanup on purpose: a clean FastVideo shutdown took ~10 s of billed B200 time per video,
    # and the container is discarded anyway.


@app.function(image=web_image, volumes={"/vol": volume})
@modal.fastapi_endpoint(method="GET")
def video(id: str, thumb: int = 0):
    """Public mp4 download (or ?thumb=1 for a jpg poster); ids are random UUIDs."""
    from fastapi import HTTPException
    from fastapi.responses import FileResponse

    try:
        uuid.UUID(id)
    except ValueError:
        raise HTTPException(status_code=404)
    path = f"{OUT_DIR}/{id}.mp4"
    if not os.path.exists(path):
        volume.reload()
    if not os.path.exists(path):
        raise HTTPException(status_code=404)
    if thumb:
        jpg = f"{OUT_DIR}/{id}.jpg"
        if not os.path.exists(jpg):
            import subprocess

            subprocess.run(
                ["ffmpeg", "-y", "-loglevel", "error", "-ss", "0.6", "-i", path, "-frames:v", "1",
                 "-vf", "scale=432:-2", "-q:v", "4", jpg],
                check=False, timeout=30,
            )
            if os.path.exists(jpg):
                volume.commit()
        if os.path.exists(jpg):
            return FileResponse(jpg, media_type="image/jpeg", headers={"Cache-Control": "public, max-age=31536000, immutable"})
        raise HTTPException(status_code=404)
    return FileResponse(path, media_type="video/mp4", headers={"Cache-Control": "public, max-age=31536000, immutable"})


@app.function(image=web_image)
@modal.asgi_app()
def api():
    import hashlib
    import hmac

    from fastapi import Depends, FastAPI, Header, HTTPException
    from pydantic import BaseModel, Field

    def check_key(x_velune_key: str = Header(default="")):
        digest = hashlib.sha256(x_velune_key.encode()).hexdigest()
        if not hmac.compare_digest(digest, API_KEY_SHA256):
            raise HTTPException(status_code=401, detail="Unauthorized")

    web = FastAPI(title="Velune H3", dependencies=[Depends(check_key)], docs_url=None, redoc_url=None, openapi_url=None)

    class GenerateBody(BaseModel):
        prompt: str = Field(min_length=1, max_length=1200)
        seconds: int = 10
        aspect: str = "9:16"
        quality: str = "hd"

    @web.post("/generate")
    def start(body: GenerateBody):
        seconds = body.seconds if body.seconds in FRAMES else 10
        width, height = SIZES.get((body.aspect, body.quality), SIZES[("9:16", "hd")])
        job_id = str(uuid.uuid4())
        jobs[job_id] = {"status": "queued", "created": time.time(), "seconds": seconds, "w": width, "h": height}
        call = FastH3().generate.spawn(job_id, body.prompt.strip(), seconds, width, height)
        jobs[job_id] = {**jobs[job_id], "call_id": call.object_id}
        return {"id": job_id}

    @web.get("/status/{job_id}")
    def status(job_id: str):
        job = jobs.get(job_id)
        if not job:
            raise HTTPException(status_code=404, detail="Unknown video")
        state = job.get("status", "queued")
        if state in ("queued", "running") and job.get("call_id"):
            try:
                modal.FunctionCall.from_id(job["call_id"]).get(timeout=0)
                state = "encoding"  # GPU part finished; the CPU step marks it done
            except TimeoutError:
                pass
            except Exception as exc:  # the GPU job raised
                return {"status": "failed", "error": str(exc)[:300]}
        if state == "encoding":
            if job.get("finished_gpu_wait", 0) == 0:
                jobs[job_id] = {**job, "finished_gpu_wait": time.time()}
            elif time.time() - job["finished_gpu_wait"] > 240:
                state = "done"  # encoder never reported back: serve the original file
            state = "done" if state == "done" else "running"
        out = {"status": state, "seconds": job.get("seconds", 10), "now": time.time()}
        if job.get("started"):
            out["started"] = job["started"]
        if state == "done":
            out["url"] = f"{video.get_web_url()}?id={job_id}"
        return out

    @web.get("/health")
    def health():
        return {"ok": True}

    return web
