"""Configuration, modality specs, built-in demo/edit presets, and .env loader for DAG."""

from __future__ import annotations

from dataclasses import dataclass
import os
from pathlib import Path

PIPELINE_DIR = Path(__file__).resolve().parent
REPO_ROOT = PIPELINE_DIR.parent
PROMPTS_DIR = PIPELINE_DIR / "prompts"
DEFAULT_OUT_DIR = PIPELINE_DIR / "outputs"


@dataclass(frozen=True)
class ModalitySpec:
    mode: str
    width: int
    height: int
    image_size: str
    framing_cue: str
    realize_prompt_file: str
    capture_frames: int = 1


MODALITIES: dict[str, ModalitySpec] = {
    "image": ModalitySpec(
        mode="image",
        width=1280,
        height=720,
        image_size="1280x736",
        framing_cue="Show the finished hero composition edge to edge, no device frame, border or UI chrome.",
        realize_prompt_file="realize_image.txt",
        capture_frames=1,
    ),
    "video": ModalitySpec(
        mode="video",
        width=1280,
        height=720,
        image_size="1280x736",
        framing_cue="Freeze one dramatic cinematic peak frame of the motion. No player chrome, captions or borders.",
        realize_prompt_file="realize_video.txt",
        capture_frames=4,
    ),
    "game3d": ModalitySpec(
        mode="game3d",
        width=1280,
        height=720,
        image_size="1280x736",
        framing_cue="Show one crisp in-play 3D viewport with clear spatial depth, lighting and architectural landmarks; no device bezel.",
        realize_prompt_file="realize_game3d.txt",
        capture_frames=2,
    ),
    "web": ModalitySpec(
        mode="web",
        width=1280,
        height=720,
        image_size="1280x736",
        framing_cue="Show one complete desktop viewport of the interactive interface with tactile lighting and clean layout; no browser chrome.",
        realize_prompt_file="realize_web.txt",
        capture_frames=1,
    ),
}

# Five orthogonal art-direction cues encourage the Dreamer to propose diverse hypotheses.
ART_DIRECTIONS: tuple[str, ...] = (
    "Architectural realism with dramatic directional daylight, crisp shadows, and tactile surface grain.",
    "Editorial studio lighting with high-contrast focal silhouette and refined complementary accents.",
    "Atmospheric depth with receding foreground-to-background planes and warm/cool light interplay.",
    "Precision craft close-up emphasizing material micro-detail, symmetry, and optical reflections.",
    "Stylized cinematic keyframe with bold color harmony, clear spatial hierarchy, and iconic framing.",
)

# Built-in Visual Demo presets ready to run via: python3 dag_pipeline/run_dag.py --preset <name>
DEMO_PRESETS: dict[str, dict[str, str]] = {
    "rose": {
        "mode": "image",
        "title": "Thirteen-Petal Cathedral Rose Window",
        "prompt": (
            "Frontal view of a circular Gothic cathedral rose window with exactly 8 turquoise lancet petals "
            "around an amber center medallion, ruby inlays, gold lead filigree, and sunlit limestone columns."
        ),
    },
    "prism": {
        "mode": "image",
        "title": "SF10 Flint-Glass Optical Prism Bench",
        "prompt": (
            "Top-down laboratory photograph of a dark M6 optical breadboard holding a matte-black collimator "
            "laser firing a tight white beam into an equilateral SF10 flint-glass prism mounted inside a brass "
            "degree ring, dispersing a sharp rainbow spectrum out the right face."
        ),
    },
    "market": {
        "mode": "web",
        "title": "Night-Market Wooden Drawer Cabinet",
        "prompt": (
            "Isometric miniature night-market diorama built inside three sliding dark-walnut apothecary drawers "
            "with warm glowing paper lanterns, wooden stalls, and a teal shop sign reading TEA in the middle drawer."
        ),
    },
    "blackhole": {
        "mode": "video",
        "title": "Relativistic Kerr Black Hole (WebGL2)",
        "prompt": (
            "Cinematic relativistic Kerr black hole seen near edge-on with glowing blue-white approaching and "
            "amber-orange receding Doppler-beamed accretion disk, razor-thin gravitationally lensed photon arcs, "
            "dark event-horizon shadow, and crisp deep-space starfield."
        ),
    },
    "monument": {
        "mode": "game3d",
        "title": "Monument Sanctuary Isometric 3D Puzzle",
        "prompt": (
            "Isometric sunlit Monument Valley sandstone temple floating above tranquil teal sea with terraced "
            "stairs, arches, a rotating brass crank wheel that aligns an impossible staircase bridge to a glowing "
            "beacon tower, and a small white-robed traveler."
        ),
    },
    "synth": {
        "mode": "web",
        "title": "TE-01 Tactile Tape Synthesizer",
        "prompt": (
            "Overhead industrial-design product interface of a brushed-aluminum portable tape synthesizer with "
            "dual spinning magnetic reels, OLED waveform screen, color-coded encoder knobs, and playable piano keys."
        ),
    },
}

# Built-in Visual Editing presets targeting real DAG artifacts inside this repository.
EDIT_PRESETS: dict[str, dict[str, str]] = {
    "market-bun": {
        "title": "Night Market Sign TEA -> BUN",
        "input": "studio/field/night-market-drawers/dag/index.html",
        "instruction": (
            "Change ONLY the middle-drawer shop sign text from 'TEA' to 'BUN'. "
            "Keep all lanterns, wooden drawers, upper/lower stalls, lighting, and camera pixel-identical."
        ),
    },
    "prism-tir": {
        "title": "Optical Prism 0 deg -> -14 deg TIR Split",
        "input": "studio/ext/app/prism_dag.html",
        "instruction": (
            "Rotate ONLY the central equilateral SF10 flint-glass prism (n_red=1.588, n_blue=1.655) 14 degrees "
            "counter-clockwise (angle = -14.0) and re-solve the Snell refraction & wavelength-dependent total "
            "internal reflection path while keeping the laser housing, brass ring ticks, and M6 breadboard fixed."
        ),
    },
    "rose-13": {
        "title": "Cathedral Rose Window 8 -> 13 Prime Petals",
        "input": "studio/ext/app/work.html",
        "instruction": (
            "Change the circular stained-glass rose window from 8 petals to exactly 13 equal prime petals "
            "(27.69 degrees each) inside the clipped aperture while keeping the outer Gothic stonework untouched."
        ),
    },
    "blackhole-64": {
        "title": "Kerr Black Hole 6 deg -> 64 deg Polar + 2 Tidal Stars",
        "input": "studio/ext/app/flagships/f18_blackhole_dag.js",
        "instruction": (
            "Elevate the Kerr black hole inclination from 6 degrees equatorial to 64 degrees polar view, "
            "push spin to extremal a = 0.998, and launch two luminous tidal stars plunging into the disk."
        ),
    },
}


@dataclass
class PipelineConfig:
    dreamer_provider: str = "minimax"
    minimax_api_key: str = ""
    minimax_api_base: str = "https://api.minimax.cn"
    minimax_group_id: str = ""
    minimax_image_model: str = "MiniMax-H3-Image"
    minimax_video_model: str = "MiniMax-H3-Lite"
    dreamer_api_key: str = ""
    dreamer_base_url: str = ""
    dreamer_image_model: str = "gpt-image-1"
    dreamer_local_dir: str = ""

    realizer_provider: str = "openai"
    openai_api_key: str = ""
    openai_base_url: str = ""
    dag_model: str = "gpt-6.3-astra"
    dag_vision_model: str = "gpt-6.3-astra"
    anthropic_api_key: str = ""
    anthropic_base_url: str = "https://api.anthropic.com"
    anthropic_model: str = "claude-sonnet-4-5"

    @classmethod
    def from_env(cls, env_path: Path | None = None) -> "PipelineConfig":
        load_dotenv(env_path)
        dag_model = env_str("DAG_MODEL", "gpt-6.3-astra")
        return cls(
            dreamer_provider=env_str("DREAMER_PROVIDER", "minimax").lower(),
            minimax_api_key=env_str("MINIMAX_API_KEY"),
            minimax_api_base=env_str("MINIMAX_API_BASE", "https://api.minimax.cn").rstrip("/"),
            minimax_group_id=env_str("MINIMAX_GROUP_ID"),
            minimax_image_model=env_str("MINIMAX_IMAGE_MODEL", "MiniMax-H3-Image"),
            minimax_video_model=env_str("MINIMAX_VIDEO_MODEL", "MiniMax-H3-Lite"),
            dreamer_api_key=env_str("DREAMER_API_KEY") or env_str("OPENAI_API_KEY"),
            dreamer_base_url=env_str("DREAMER_BASE_URL") or env_str("OPENAI_BASE_URL"),
            dreamer_image_model=env_str("DREAMER_IMAGE_MODEL", "gpt-image-1"),
            dreamer_local_dir=env_str("DREAMER_LOCAL_DIR"),
            realizer_provider=env_str("REALIZER_PROVIDER", "openai").lower(),
            openai_api_key=env_str("OPENAI_API_KEY"),
            openai_base_url=env_str("OPENAI_BASE_URL"),
            dag_model=dag_model,
            dag_vision_model=env_str("DAG_VISION_MODEL", dag_model),
            anthropic_api_key=env_str("ANTHROPIC_API_KEY"),
            anthropic_base_url=env_str("ANTHROPIC_BASE_URL", "https://api.anthropic.com").rstrip("/"),
            anthropic_model=env_str("ANTHROPIC_MODEL", "claude-sonnet-4-5"),
        )


def load_dotenv(env_path: Path | None = None) -> None:
    """Minimal zero-dependency .env loader (existing shell env vars take precedence)."""
    candidates = [env_path] if env_path else [PIPELINE_DIR / ".env", REPO_ROOT / ".env"]
    for path in candidates:
        if path and path.is_file():
            for raw in path.read_text(encoding="utf-8").splitlines():
                line = raw.strip()
                if not line or line.startswith("#") or "=" not in line:
                    continue
                key, val = line.split("=", 1)
                val = val.split(" #", 1)[0].strip().strip('"').strip("'")
                os.environ.setdefault(key.strip(), val)


def read_prompt(filename: str) -> str:
    return (PROMPTS_DIR / filename).read_text(encoding="utf-8").strip()


def env_str(name: str, default: str = "") -> str:
    return os.environ.get(name, default).strip()
