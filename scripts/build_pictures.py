#!/usr/bin/env python3
"""Generate the face and building pictures in img/ and img/pictures.js.

Every picture is a small 64×64 SVG in the same flat style as img/trainer.svg.
Faces are put together from parts (hair, hat, glasses, beard, shirt …),
buildings are drawn one by one. The list of all pictures with their German
names is written to img/pictures.js, which pictures.js reads.

Usage:
    uv run scripts/build_pictures.py

Only the Python standard library is needed. Hand-drawn pictures such as
img/trainer.svg are not touched; they are listed in HANDMADE below.
"""

import json
from pathlib import Path

IMG = Path(__file__).resolve().parent.parent / "img"

# Pictures drawn by hand (not generated, but listed in img/pictures.js).
HANDMADE = {"trainer": "Fußballtrainer"}

INK = "#3a2a20"
SKIN = {
    "hell": ("#f7c9a0", "#f2b98d"),
    "rosa": ("#fbd3c0", "#f2bca6"),
    "mittel": ("#e0a878", "#d29466"),
    "oliv": ("#c98e5d", "#b97c4c"),
    "dunkel": ("#8d5a3b", "#7a4b30"),
    "sehrdunkel": ("#6b412a", "#5a3522"),
}
HAIR = {
    "blond": "#f2c94c",
    "braun": "#7a4a26",
    "dunkel": "#3b2a20",
    "schwarz": "#1f1a17",
    "rot": "#c8552b",
    "grau": "#b9b9b9",
    "weiss": "#ececec",
}


def svg(comment, *parts):
    body = "\n".join(f"  {part}" for part in parts if part)
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">\n  <!-- {comment} -->\n{body}\n</svg>\n'


# ----- Faces -----


def hair_back(style, color):
    return {
        "lang": f'<path d="M14 30c0-14 8-21 18-21s18 7 18 21v15c0 3-4 4-8 3H22c-4 1-8 0-8-3z" fill="{color}"/>',
        "schulter": f'<path d="M15 30c0-13 7-20 17-20s17 7 17 20v8c0 3-3 4-6 3H21c-3 1-6 0-6-3z" fill="{color}"/>',
        "locken": "".join(
            f'<circle cx="{x}" cy="{y}" r="6" fill="{color}"/>'
            for x, y in [
                (16, 34),
                (15, 26),
                (18, 18),
                (24, 12),
                (32, 10),
                (40, 12),
                (46, 18),
                (49, 26),
                (48, 34),
            ]
        ),
        "afro": f'<circle cx="32" cy="24" r="20" fill="{color}"/>',
        "dutt": f'<circle cx="32" cy="9" r="6.5" fill="{color}"/>',
        "pferdeschwanz": f'<path d="M44 16c8 0 11 8 9 18c-1 5-4 8-6 9c1-6 0-12-5-17z" fill="{color}"/>',
        "zoepfe": "".join(
            f'<circle cx="{x}" cy="{y}" r="3.6" fill="{color}"/>'
            for x in (14.5, 49.5)
            for y in (32, 38, 44)
        )
        + "".join(
            f'<circle cx="{x}" cy="48.5" r="2" fill="#e8463a"/>' for x in (14.5, 49.5)
        ),
        "zwei_zoepfe_hoch": "".join(
            f'<circle cx="{x}" cy="15" r="6" fill="{color}"/>' for x in (14, 50)
        ),
    }.get(style, "")


def hair_front(style, color):
    fringe = f'<path d="M16.5 29c-1.5-12 5.5-19.5 15.5-19.5S49 17 47.5 29c-1.5-3-2.5-6-3.5-8c-6 2-18 2-24-1c-1 3-2 6-3.5 9z" fill="{color}"/>'
    side = f'<path d="M16.5 29c-1.5-12 5.5-19.5 15.5-19.5S49 17 47.5 29c-1-4-2-7-4-9c-8 1-15-1-19-5c-2 5-5 10-7.5 14z" fill="{color}"/>'
    return {
        "kurz": fringe,
        "lang": side,
        "schulter": fringe,
        "dutt": f'<path d="M16.5 28c-1-11 6-17.5 15.5-17.5S48.5 17 47.5 28c-3-6-8-9-15.5-9s-12.5 3-15.5 9z" fill="{color}"/>',
        "pferdeschwanz": f'<path d="M16.5 28c-1-11 6-17.5 15.5-17.5S48.5 17 47.5 28c-3-6-8-9-15.5-9s-12.5 3-15.5 9z" fill="{color}"/>',
        "zoepfe": f'<path d="M16.5 29c-1.5-12 5.5-19.5 15.5-19.5S49 17 47.5 29c-3-6-8-9-15.5-9s-12.5 3-15.5 9z" fill="{color}"/><path d="M32 10v9" stroke="{INK}" stroke-opacity=".25" stroke-width="1.2"/>',
        "zwei_zoepfe_hoch": fringe,
        "stachel": f'<path d="M17 26l-1-9 5 3 2-9 4 6 5-8 4 8 4-6 2 9 5-3-1 9c-4-4-9-6-15-6s-11 2-15 6z" fill="{color}"/>',
        "locken": "".join(
            f'<circle cx="{x}" cy="{y}" r="4.5" fill="{color}"/>'
            for x, y in [(19, 20), (24, 15), (30, 13), (36, 13), (41, 15), (45, 20)]
        ),
        "afro": "".join(
            f'<circle cx="{x}" cy="{y}" r="5" fill="{color}"/>'
            for x, y in [(19, 19), (25, 15), (32, 14), (39, 15), (45, 19)]
        ),
        "glatze": f'<path d="M16 31c0-5 1-8 3-9v9zM48 31c0-5-1-8-3-9v9z" fill="{color}"/>',
        "glatze_ganz": "",
        "baby": f'<path d="M32 13c-3-3-1-7 3-6c-3 1-3 4-1 5z" fill="{color}" stroke="{color}" stroke-width="1.5"/>',
    }.get(style, "")


HATS = {
    "polizei": '<path d="M15 18c0-8 8-12 17-12s17 4 17 12z" fill="#2c3e66"/><rect x="14" y="16" width="36" height="5" rx="2" fill="#1d2a47"/><path d="M20 21h24l-3 3H23z" fill="#111"/><circle cx="32" cy="12" r="3" fill="#ffd23f"/>',
    "feuerwehr": '<path d="M15 24c0-10 7-16 17-16s17 6 17 16z" fill="#d7262c"/><path d="M11 24h42c0 2-1 3-3 3H14c-2 0-3-1-3-3z" fill="#b01c22"/><path d="M32 8v16" stroke="#9e1a1f" stroke-width="3"/><rect x="28" y="14" width="8" height="7" rx="1.5" fill="#ffd23f"/>',
    "koch": '<circle cx="24" cy="10" r="7" fill="#fff" stroke="#d5d9df"/><circle cx="32" cy="7" r="8" fill="#fff" stroke="#d5d9df"/><circle cx="40" cy="10" r="7" fill="#fff" stroke="#d5d9df"/><rect x="19" y="10" width="26" height="12" fill="#fff"/><rect x="19" y="18" width="26" height="5" fill="#eef1f5" stroke="#d5d9df"/>',
    "bau": '<path d="M15 24c0-10 7-16 17-16s17 6 17 16z" fill="#ffc21a"/><path d="M12 24h40c0 2-1 3-3 3H15c-2 0-3-1-3-3z" fill="#e6a800"/><path d="M28 9h8v15h-8z" fill="#ffd75a"/>',
    "stroh": '<ellipse cx="32" cy="20" rx="25" ry="5" fill="#e9c46a" stroke="#c9a04a"/><path d="M20 20c0-8 5-12 12-12s12 4 12 12z" fill="#f0d27c" stroke="#c9a04a"/><path d="M20 17h24v3H20z" fill="#e8463a"/>',
    "haube": '<path d="M16 24c0-10 7-16 16-16s16 6 16 16z" fill="#2fa36b"/><rect x="15" y="21" width="34" height="6" rx="3" fill="#24875a"/><circle cx="32" cy="7" r="4" fill="#fff"/>',
    "kappe": '<path d="M16.5 23c0-10 7-15 15.5-15s15.5 5 15.5 15z" fill="#2f6fd6"/><path d="M8 22.5h26v4.5h-21c-3 0-5-1.5-5-4.5z" fill="#2459b0"/><circle cx="32" cy="9" r="2" fill="#2459b0"/>',
    "post": '<path d="M16.5 23c0-10 7-15 15.5-15s15.5 5 15.5 15z" fill="#ffc21a"/><path d="M30 22.5h26c0 3-2 4.5-5 4.5H32z" fill="#e6a800"/><circle cx="32" cy="15" r="3" fill="#1d2a47"/>',
    "krone": '<path d="M19 19l-1-10 7 5 7-8 7 8 7-5-1 10z" fill="#ffd23f" stroke="#e0a800"/><circle cx="32" cy="12" r="1.8" fill="#e8463a"/>',
    "schleife": '<path d="M38 12l6-5v10zM50 12l-6-5v10z" fill="#ff6fa8"/><circle cx="44" cy="12" r="2.5" fill="#e04d8a"/>',
}

SHIRTS = {
    "kragen": lambda c: (
        f'<path d="M8 64c0-13 10-20 24-20s24 7 24 20z" fill="{c}"/><path d="M25 45l7 6 7-6" fill="#fff"/>'
    ),
    "tshirt": lambda c: (
        f'<path d="M8 64c0-13 10-20 24-20s24 7 24 20z" fill="{c}"/><path d="M26 45c2 3 10 3 12 0" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="2"/>'
    ),
    "krawatte": lambda c: (
        f'<path d="M8 64c0-13 10-20 24-20s24 7 24 20z" fill="{c}"/><path d="M25 45l7 6 7-6" fill="#fff"/><path d="M30 50h4l2 11-4 3-4-3z" fill="#e8463a"/>'
    ),
    "kittel": lambda c: (
        f'<path d="M8 64c0-13 10-20 24-20s24 7 24 20z" fill="#fff" stroke="#d5d9df"/><path d="M26 45l6 12 6-12" fill="{c}"/><path d="M32 57v7" stroke="#d5d9df" stroke-width="1.5"/><path d="M22 47c-2 8 2 12 6 12" fill="none" stroke="#555" stroke-width="2"/><circle cx="28" cy="59" r="2.5" fill="#8a97a6"/>'
    ),
    "kochjacke": lambda c: (
        f'<path d="M8 64c0-13 10-20 24-20s24 7 24 20z" fill="#fff" stroke="#d5d9df"/><path d="M26 45h12l-2 4H28z" fill="{c}"/>'
        + "".join(
            f'<circle cx="{x}" cy="{y}" r="1.4" fill="#9aa5b1"/>'
            for x in (28, 36)
            for y in (53, 59)
        )
    ),
    "warnweste": lambda c: (
        f'<path d="M8 64c0-13 10-20 24-20s24 7 24 20z" fill="{c}"/><path d="M14 52h36M11 59h42" stroke="#d9e1e8" stroke-width="3"/><path d="M26 45l6 6 6-6" fill="#5b6470"/>'
    ),
    "uniform": lambda c: (
        f'<path d="M8 64c0-13 10-20 24-20s24 7 24 20z" fill="{c}"/><path d="M25 45l7 6 7-6" fill="#cfd8e3"/><path d="M42 53h7v5h-7z" fill="#ffd23f"/><circle cx="32" cy="56" r="1.3" fill="#ffd23f"/><circle cx="32" cy="61" r="1.3" fill="#ffd23f"/>'
    ),
    "feuerwehr": lambda c: (
        f'<path d="M8 64c0-13 10-20 24-20s24 7 24 20z" fill="{c}"/><path d="M12 56h40" stroke="#ffd23f" stroke-width="3.5"/><path d="M12 56h40" stroke="#d9e1e8" stroke-width="1.2"/>'
    ),
    "kleid": lambda c: (
        f'<path d="M8 64c0-13 10-20 24-20s24 7 24 20z" fill="{c}"/><path d="M26 45c3 4 9 4 12 0" fill="#fff" fill-opacity=".7"/>'
        + "".join(
            f'<circle cx="{x}" cy="{y}" r="1.6" fill="#fff" fill-opacity=".7"/>'
            for x, y in [(18, 55), (26, 60), (38, 58), (46, 54), (32, 52)]
        )
    ),
    "strampler": lambda c: (
        f'<path d="M12 64c0-11 9-18 20-18s20 7 20 18z" fill="{c}"/><circle cx="32" cy="55" r="3" fill="#fff" fill-opacity=".7"/>'
    ),
    "latzhose": lambda c: (
        f'<path d="M8 64c0-13 10-20 24-20s24 7 24 20z" fill="#e8463a"/><path d="M20 50h24v14H20z" fill="{c}"/><path d="M20 50l-3-5M44 50l3-5" stroke="{c}" stroke-width="3"/><circle cx="22" cy="52" r="1.3" fill="#ffd23f"/><circle cx="42" cy="52" r="1.3" fill="#ffd23f"/>'
    ),
    "post": lambda c: (
        f'<path d="M8 64c0-13 10-20 24-20s24 7 24 20z" fill="{c}"/><path d="M20 46l26 18" stroke="#7a4a26" stroke-width="3"/><rect x="40" y="54" width="14" height="10" rx="2" fill="#a0652f"/>'
    ),
}


def face(
    comment,
    *,
    skin="hell",
    hair="kurz",
    hair_color="braun",
    shirt="tshirt",
    shirt_color="#2f6fd6",
    hat=None,
    glasses=False,
    beard=None,
    freckles=False,
    cheeks=False,
    earrings=False,
    bow=False,
    baby=False,
    wrinkles=False,
    lipstick=False,
):
    face_color, shade = SKIN[skin]
    color = HAIR[hair_color]
    head_r = 16 if baby else 15
    parts = [
        hair_back(hair, color)
        if hat not in ("feuerwehr", "bau", "polizei") or hair in ("lang", "zoepfe")
        else ""
    ]
    parts.append(SHIRTS[shirt](shirt_color))
    parts.append(f'<rect x="27" y="38" width="10" height="9" rx="3" fill="{shade}"/>')
    parts.append(f'<circle cx="32" cy="27" r="{head_r}" fill="{face_color}"/>')
    parts.append(
        f'<circle cx="{32 - head_r}" cy="28" r="3.5" fill="{shade}"/><circle cx="{32 + head_r}" cy="28" r="3.5" fill="{shade}"/>'
    )
    if earrings:
        parts.append(
            f'<circle cx="{32 - head_r}" cy="32.5" r="1.6" fill="#ffd23f"/><circle cx="{32 + head_r}" cy="32.5" r="1.6" fill="#ffd23f"/>'
        )
    if not hat or hat in (
        "krone",
        "schleife",
        "koch",
        "stroh",
        "haube",
        "kappe",
        "post",
    ):
        if not (
            hat in ("koch", "haube", "kappe", "post", "stroh")
            and hair in ("kurz", "stachel", "glatze_ganz")
        ):
            parts.append(hair_front(hair, color))
    if cheeks or baby:
        parts.append(
            '<circle cx="22" cy="34" r="3" fill="#ff8f8f" fill-opacity=".45"/><circle cx="42" cy="34" r="3" fill="#ff8f8f" fill-opacity=".45"/>'
        )
    if freckles:
        parts.append(
            "".join(
                f'<circle cx="{x}" cy="{y}" r=".9" fill="#b0663a"/>'
                for x, y in [
                    (22, 32),
                    (24.5, 33.5),
                    (21.5, 34.5),
                    (42, 32),
                    (39.5, 33.5),
                    (42.5, 34.5),
                ]
            )
        )
    if wrinkles:
        parts.append(
            f'<path d="M20 26c1-1 3-1 4 0M40 26c1-1 3-1 4 0M27 19h10" stroke="{shade}" stroke-width="1.3" fill="none" stroke-linecap="round"/>'
        )
    eye_r = 2.4 if baby else 2
    parts.append(
        f'<circle cx="26" cy="29" r="{eye_r}" fill="{INK}"/><circle cx="38" cy="29" r="{eye_r}" fill="{INK}"/>'
    )
    if baby:
        parts.append(
            '<circle cx="26.8" cy="28.2" r=".8" fill="#fff"/><circle cx="38.8" cy="28.2" r=".8" fill="#fff"/>'
        )
    if beard == "vollbart":
        parts.append(
            f'<path d="M17 28c0 11 6 17 15 17s15-6 15-17c-2 3-3 5-5 6c-2-2-6-3-10-3s-8 1-10 3c-2-1-3-3-5-6z" fill="{color}"/>'
        )
        parts.append(f'<ellipse cx="32" cy="37" rx="4" ry="2.2" fill="{face_color}"/>')
    if beard in ("vollbart", "schnurrbart"):
        parts.append(
            f'<path d="M25 34.5c2-2.5 5-2.5 7-1c2-1.5 5-1.5 7 1c-2 1.5-5 1.5-7 0c-2 1.5-5 1.5-7 0z" fill="{color}"/>'
        )
    mouth_y = 37 if beard else 36
    lip = "#d6455a" if lipstick else INK
    parts.append(
        f'<path d="M27 {mouth_y}c3 2.5 7 2.5 10 0" stroke="{lip}" stroke-width="2" fill="none" stroke-linecap="round"/>'
    )
    if glasses:
        parts.append(
            f'<circle cx="26" cy="29" r="4.6" fill="#fff" fill-opacity=".25" stroke="{INK}" stroke-width="1.6"/><circle cx="38" cy="29" r="4.6" fill="#fff" fill-opacity=".25" stroke="{INK}" stroke-width="1.6"/><path d="M30.6 29h2.8M21.4 28l-4.4-1.5M42.6 28l4.4-1.5" stroke="{INK}" stroke-width="1.6"/>'
        )
    if hat:
        parts.append(HATS[hat])
    if bow:
        parts.append(HATS["schleife"])
    return svg(comment, *parts)


FACES = {
    # token: (label, face arguments)
    "maedchen_zoepfe": (
        "Mädchen mit Zöpfen",
        dict(
            hair="zoepfe",
            hair_color="blond",
            shirt="kleid",
            shirt_color="#ff6fa8",
            freckles=True,
        ),
    ),
    "maedchen_pferdeschwanz": (
        "Mädchen mit Pferdeschwanz",
        dict(
            skin="mittel",
            hair="pferdeschwanz",
            hair_color="braun",
            shirt="tshirt",
            shirt_color="#8e5bd6",
            cheeks=True,
        ),
    ),
    "maedchen_locken": (
        "Mädchen mit Locken",
        dict(
            skin="dunkel",
            hair="afro",
            hair_color="schwarz",
            shirt="tshirt",
            shirt_color="#ffb020",
            bow=True,
        ),
    ),
    "maedchen_schleife": (
        "Mädchen mit Schleife",
        dict(
            skin="rosa",
            hair="schulter",
            hair_color="rot",
            shirt="kleid",
            shirt_color="#2fb4a5",
            bow=True,
            freckles=True,
        ),
    ),
    "maedchen_brille": (
        "Mädchen mit Brille",
        dict(
            skin="oliv",
            hair="zwei_zoepfe_hoch",
            hair_color="dunkel",
            shirt="tshirt",
            shirt_color="#e8463a",
            glasses=True,
        ),
    ),
    "bub_strubbel": (
        "Bub mit Strubbelhaaren",
        dict(
            hair="stachel",
            hair_color="rot",
            shirt="tshirt",
            shirt_color="#2fa36b",
            freckles=True,
        ),
    ),
    "bub_locken": (
        "Bub mit Locken",
        dict(
            skin="sehrdunkel",
            hair="locken",
            hair_color="schwarz",
            shirt="tshirt",
            shirt_color="#ffc21a",
        ),
    ),
    "bub_kappe": (
        "Bub mit Kappe",
        dict(
            skin="mittel",
            hair="kurz",
            hair_color="dunkel",
            shirt="tshirt",
            shirt_color="#e8463a",
            hat="kappe",
        ),
    ),
    "bub_brille": (
        "Bub mit Brille",
        dict(
            skin="rosa",
            hair="kurz",
            hair_color="blond",
            shirt="kragen",
            shirt_color="#5b8def",
            glasses=True,
        ),
    ),
    "bub_haube": (
        "Bub mit Haube",
        dict(
            skin="oliv",
            hair="kurz",
            hair_color="braun",
            shirt="tshirt",
            shirt_color="#3d4b63",
            hat="haube",
            cheeks=True,
        ),
    ),
    "baby": (
        "Baby",
        dict(
            skin="rosa",
            hair="baby",
            hair_color="blond",
            shirt="strampler",
            shirt_color="#8fd3ff",
            baby=True,
        ),
    ),
    "baby_dunkel": (
        "Baby mit Schleife",
        dict(
            skin="dunkel",
            hair="baby",
            hair_color="schwarz",
            shirt="strampler",
            shirt_color="#ffb3d1",
            baby=True,
            bow=True,
        ),
    ),
    "frau_lang": (
        "Frau mit langen Haaren",
        dict(
            hair="lang",
            hair_color="braun",
            shirt="tshirt",
            shirt_color="#2fb4a5",
            earrings=True,
            lipstick=True,
        ),
    ),
    "frau_blond": (
        "Frau mit blonden Haaren",
        dict(
            skin="rosa",
            hair="schulter",
            hair_color="blond",
            shirt="kragen",
            shirt_color="#e8463a",
            earrings=True,
        ),
    ),
    "frau_locken": (
        "Frau mit Locken",
        dict(
            skin="sehrdunkel",
            hair="afro",
            hair_color="schwarz",
            shirt="kleid",
            shirt_color="#ffb020",
            earrings=True,
            lipstick=True,
        ),
    ),
    "frau_dutt": (
        "Frau mit Dutt",
        dict(
            skin="mittel",
            hair="dutt",
            hair_color="dunkel",
            shirt="tshirt",
            shirt_color="#8e5bd6",
            glasses=True,
        ),
    ),
    "frau_rot": (
        "Frau mit roten Haaren",
        dict(
            hair="lang",
            hair_color="rot",
            shirt="kleid",
            shirt_color="#2fa36b",
            freckles=True,
        ),
    ),
    "frau_kurz": (
        "Frau mit kurzen Haaren",
        dict(
            skin="oliv",
            hair="kurz",
            hair_color="schwarz",
            shirt="kragen",
            shirt_color="#ff8a3d",
            earrings=True,
        ),
    ),
    "mann_kurz": (
        "Mann mit kurzen Haaren",
        dict(hair="kurz", hair_color="braun", shirt="kragen", shirt_color="#3d4b63"),
    ),
    "mann_bart": (
        "Mann mit Bart",
        dict(
            skin="mittel",
            hair="kurz",
            hair_color="dunkel",
            shirt="tshirt",
            shirt_color="#2fa36b",
            beard="vollbart",
        ),
    ),
    "mann_rotbart": (
        "Mann mit rotem Bart",
        dict(
            skin="rosa",
            hair="stachel",
            hair_color="rot",
            shirt="kragen",
            shirt_color="#5b8def",
            beard="vollbart",
        ),
    ),
    "mann_glatze": (
        "Mann mit Glatze",
        dict(
            skin="oliv",
            hair="glatze",
            hair_color="dunkel",
            shirt="krawatte",
            shirt_color="#5b6470",
            glasses=True,
        ),
    ),
    "mann_schnurrbart": (
        "Mann mit Schnurrbart",
        dict(
            skin="dunkel",
            hair="kurz",
            hair_color="schwarz",
            shirt="kragen",
            shirt_color="#e8463a",
            beard="schnurrbart",
        ),
    ),
    "mann_locken": (
        "Mann mit Locken",
        dict(
            skin="sehrdunkel",
            hair="locken",
            hair_color="schwarz",
            shirt="tshirt",
            shirt_color="#ffc21a",
        ),
    ),
    "mann_lang": (
        "Mann mit langen Haaren",
        dict(
            hair="schulter",
            hair_color="blond",
            shirt="tshirt",
            shirt_color="#3d4b63",
            beard="schnurrbart",
        ),
    ),
    "oma_dutt": (
        "Oma mit Dutt",
        dict(
            hair="dutt",
            hair_color="grau",
            shirt="kleid",
            shirt_color="#8e5bd6",
            glasses=True,
            wrinkles=True,
            cheeks=True,
        ),
    ),
    "oma_locken": (
        "Oma mit Locken",
        dict(
            skin="mittel",
            hair="locken",
            hair_color="weiss",
            shirt="kragen",
            shirt_color="#2fb4a5",
            wrinkles=True,
            earrings=True,
        ),
    ),
    "oma_dunkel": (
        "Oma mit Brille",
        dict(
            skin="dunkel",
            hair="afro",
            hair_color="grau",
            shirt="kleid",
            shirt_color="#e8463a",
            glasses=True,
            wrinkles=True,
        ),
    ),
    "opa_glatze": (
        "Opa mit Glatze",
        dict(
            hair="glatze",
            hair_color="weiss",
            shirt="kragen",
            shirt_color="#7a8a5a",
            glasses=True,
            beard="schnurrbart",
            wrinkles=True,
        ),
    ),
    "opa_bart": (
        "Opa mit Bart",
        dict(
            skin="oliv",
            hair="kurz",
            hair_color="grau",
            shirt="krawatte",
            shirt_color="#3d4b63",
            beard="vollbart",
            wrinkles=True,
        ),
    ),
    "opa_hut": (
        "Opa mit Strohhut",
        dict(
            skin="mittel",
            hair="glatze",
            hair_color="weiss",
            shirt="latzhose",
            shirt_color="#3d6fb0",
            hat="stroh",
            wrinkles=True,
        ),
    ),
    "polizistin": (
        "Polizistin",
        dict(
            skin="mittel",
            hair="lang",
            hair_color="dunkel",
            shirt="uniform",
            shirt_color="#2c3e66",
            hat="polizei",
        ),
    ),
    "polizist": (
        "Polizist",
        dict(
            hair="kurz",
            hair_color="blond",
            shirt="uniform",
            shirt_color="#2c3e66",
            hat="polizei",
            beard="schnurrbart",
        ),
    ),
    "feuerwehrmann": (
        "Feuerwehrmann",
        dict(
            skin="oliv",
            hair="kurz",
            hair_color="dunkel",
            shirt="feuerwehr",
            shirt_color="#2b3440",
            hat="feuerwehr",
            beard="vollbart",
        ),
    ),
    "feuerwehrfrau": (
        "Feuerwehrfrau",
        dict(
            hair="zoepfe",
            hair_color="rot",
            shirt="feuerwehr",
            shirt_color="#2b3440",
            hat="feuerwehr",
            freckles=True,
        ),
    ),
    "aerztin": (
        "Ärztin",
        dict(
            skin="dunkel",
            hair="dutt",
            hair_color="schwarz",
            shirt="kittel",
            shirt_color="#8fd3ff",
            glasses=True,
        ),
    ),
    "arzt": (
        "Arzt",
        dict(
            hair="glatze",
            hair_color="grau",
            shirt="kittel",
            shirt_color="#8fd3ff",
            beard="vollbart",
        ),
    ),
    "koch": (
        "Koch",
        dict(
            skin="rosa",
            hair="kurz",
            hair_color="braun",
            shirt="kochjacke",
            shirt_color="#e8463a",
            hat="koch",
            beard="schnurrbart",
            cheeks=True,
        ),
    ),
    "koechin": (
        "Köchin",
        dict(
            skin="sehrdunkel",
            hair="kurz",
            hair_color="schwarz",
            shirt="kochjacke",
            shirt_color="#2fa36b",
            hat="koch",
        ),
    ),
    "bauarbeiter": (
        "Bauarbeiter",
        dict(
            skin="mittel",
            hair="kurz",
            hair_color="braun",
            shirt="warnweste",
            shirt_color="#ff8a3d",
            hat="bau",
            beard="vollbart",
        ),
    ),
    "baeuerin": (
        "Bäuerin",
        dict(
            hair="zoepfe",
            hair_color="blond",
            shirt="latzhose",
            shirt_color="#3d6fb0",
            hat="stroh",
            cheeks=True,
        ),
    ),
    "lehrer": (
        "Lehrer",
        dict(
            skin="oliv",
            hair="kurz",
            hair_color="grau",
            shirt="krawatte",
            shirt_color="#7a8a5a",
            glasses=True,
        ),
    ),
    "brieftraegerin": (
        "Briefträgerin",
        dict(
            skin="rosa",
            hair="lang",
            hair_color="braun",
            shirt="post",
            shirt_color="#ffc21a",
            hat="post",
        ),
    ),
    "koenigin": (
        "Königin",
        dict(
            hair="lang",
            hair_color="blond",
            shirt="kleid",
            shirt_color="#8e5bd6",
            hat="krone",
            earrings=True,
            lipstick=True,
        ),
    ),
}


# ----- Buildings -----

GRASS = '<rect x="2" y="56" width="60" height="7" rx="3.5" fill="#7cc46a"/>'


def window(x, y, w=8, h=8, frame="#fff", glass="#8fd3ff"):
    return (
        f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="1" fill="{glass}" stroke="{frame}" stroke-width="1.5"/>'
        f'<path d="M{x + w / 2} {y}v{h}M{x} {y + h / 2}h{w}" stroke="{frame}" stroke-width="1.2"/>'
    )


def door(x, y, w=8, h=12, color="#8b5a2b"):
    return (
        f'<path d="M{x} {y + h}v-{h - w / 2}a{w / 2} {w / 2} 0 0 1 {w} 0v{h - w / 2}z" fill="{color}"/>'
        f'<circle cx="{x + w - 2}" cy="{y + h * 0.6}" r=".9" fill="#ffd23f"/>'
    )


def sign(x, y, w, text, fill="#fff", color=INK, size=6):
    return (
        f'<rect x="{x}" y="{y}" width="{w}" height="{size + 3}" rx="1.5" fill="{fill}"/>'
        f'<text x="{x + w / 2}" y="{y + size + 0.8}" font-family="Arial,Helvetica,sans-serif" font-weight="bold" '
        f'font-size="{size}" text-anchor="middle" fill="{color}">{text}</text>'
    )


BUILDINGS = {
    "haus_rot": (
        "Haus mit rotem Dach",
        svg(
            "Einfamilienhaus mit rotem Dach",
            GRASS,
            '<rect x="40" y="12" width="6" height="12" fill="#8a5a44"/>',
            '<rect x="12" y="30" width="40" height="28" fill="#fff3d6"/>',
            '<path d="M6 32L32 10l26 22z" fill="#e8463a"/>',
            window(17, 36),
            window(39, 36),
            door(28, 44, 8, 14),
        ),
    ),
    "haus_blau": (
        "Blaues Haus",
        svg(
            "Blaues Haus mit Garten",
            GRASS,
            '<rect x="14" y="28" width="36" height="30" fill="#7fb2e5"/>',
            '<path d="M9 30L32 12l23 18z" fill="#5b6470"/>',
            window(18, 34),
            window(38, 34),
            door(28, 45, 8, 13, "#fff"),
            '<path d="M4 56v-6M8 56v-6M56 56v-6M60 56v-6M3 52h8M53 52h8" stroke="#fff" stroke-width="1.5"/>',
            '<circle cx="9" cy="47" r="3" fill="#ffd23f"/><circle cx="56" cy="47" r="3" fill="#ff6fa8"/>',
        ),
    ),
    "haus_gelb": (
        "Gelbes Haus",
        svg(
            "Gelbes Haus mit zwei Stockwerken",
            GRASS,
            '<rect x="14" y="18" width="36" height="40" fill="#ffd75a"/>',
            '<path d="M10 20L32 6l22 14z" fill="#a0522d"/>',
            window(18, 24),
            window(38, 24),
            window(18, 38),
            window(38, 38),
            door(28, 44, 8, 14, "#2fa36b"),
        ),
    ),
    "bauernhof": (
        "Bauernhof",
        svg(
            "Bauernhof mit Scheune und Silo",
            GRASS,
            '<rect x="46" y="18" width="12" height="40" fill="#c9ced6"/><path d="M46 18a6 6 0 0 1 12 0z" fill="#8a97a6"/>',
            '<rect x="6" y="30" width="40" height="28" fill="#c5322a"/>',
            '<path d="M3 32L26 12l23 20z" fill="#7a2a20"/>',
            '<rect x="18" y="40" width="16" height="18" fill="#fff"/><path d="M18 40l16 18M34 40L18 58" stroke="#c5322a" stroke-width="2"/>',
            '<rect x="22" y="24" width="8" height="7" fill="#fff"/>',
        ),
    ),
    "kirche": (
        "Kirche",
        svg(
            "Kirche mit Turm",
            GRASS,
            '<rect x="26" y="20" width="14" height="38" fill="#f3ead8"/>',
            '<path d="M24 22L33 4l9 18z" fill="#2f8a6b"/><path d="M33 0v6M30.5 2.5h5" stroke="#ffd23f" stroke-width="1.8"/>',
            '<circle cx="33" cy="28" r="3.5" fill="#fff" stroke="#8a97a6"/><path d="M33 26v2h1.8" stroke="#3a2a20" stroke-width=".9" fill="none"/>',
            '<rect x="8" y="36" width="18" height="22" fill="#f3ead8"/><path d="M6 38l10-10 12 0v10z" fill="#a0522d"/>',
            '<rect x="40" y="36" width="16" height="22" fill="#f3ead8"/><path d="M40 28h8l10 10H40z" fill="#a0522d"/>',
            '<path d="M13 52v-8a3 3 0 0 1 6 0v8zM45 52v-8a3 3 0 0 1 6 0v8z" fill="#8fd3ff" stroke="#c9a04a"/>',
            door(29, 44, 8, 14),
        ),
    ),
    "schule": (
        "Schule",
        svg(
            "Schule mit Uhr und Fahne",
            GRASS,
            '<rect x="4" y="26" width="56" height="32" fill="#f2a65a"/>',
            '<path d="M2 28L32 12l30 16z" fill="#8a5a44"/>',
            '<circle cx="32" cy="22" r="4" fill="#fff" stroke="#5b6470"/><path d="M32 20v2h1.8" stroke="#3a2a20" stroke-width="1" fill="none"/>',
            window(8, 31, 7, 7),
            window(18, 31, 7, 7),
            window(39, 31, 7, 7),
            window(49, 31, 7, 7),
            window(8, 44, 7, 7),
            window(18, 44, 7, 7),
            window(39, 44, 7, 7),
            window(49, 44, 7, 7),
            '<rect x="27" y="40" width="10" height="18" fill="#2f6fd6"/><path d="M32 40v18" stroke="#fff" stroke-width="1"/>',
            '<path d="M58 12v-10" stroke="#5b6470" stroke-width="1.2"/><path d="M58 2h-7v5h7z" fill="#e8463a"/><path d="M51 4.2h7" stroke="#fff" stroke-width="1.4"/>',
        ),
    ),
    "kindergarten": (
        "Kindergarten",
        svg(
            "Bunter Kindergarten mit Rutsche",
            GRASS,
            '<rect x="6" y="28" width="38" height="30" fill="#ffe08a"/>',
            '<path d="M3 30l22-18 22 18z" fill="#ff6fa8"/>',
            '<circle cx="25" cy="23" r="3.5" fill="#ffd23f"/>',
            '<rect x="10" y="34" width="8" height="8" rx="4" fill="#8fd3ff" stroke="#2fa36b" stroke-width="1.5"/>',
            '<rect x="32" y="34" width="8" height="8" rx="4" fill="#8fd3ff" stroke="#2f6fd6" stroke-width="1.5"/>',
            door(21, 44, 8, 14, "#2fa36b"),
            '<rect x="12" y="46" width="3" height="3" fill="#e8463a"/><rect x="15" y="49" width="3" height="3" fill="#2f6fd6"/><rect x="12" y="52" width="3" height="3" fill="#ffc21a"/>',
            '<path d="M48 58V36M48 38h6l6 20" stroke="#5b6470" stroke-width="2" fill="none"/><path d="M48 42h2M48 47h2M48 52h2" stroke="#5b6470" stroke-width="1.5"/><path d="M54 38l6 20" stroke="#e8463a" stroke-width="3.5"/>',
        ),
    ),
    "supermarkt": (
        "Supermarkt",
        svg(
            "Supermarkt mit Einkaufswagen",
            GRASS,
            '<rect x="4" y="22" width="56" height="36" fill="#f5f5f5" stroke="#d5d9df"/>',
            '<rect x="4" y="18" width="56" height="10" fill="#ffd23f"/>',
            sign(14, 19, 36, "MARKT", "#e8463a", "#fff", 6),
            '<path d="M4 28h56" stroke="#e8463a" stroke-width="2"/>',
            '<rect x="8" y="33" width="20" height="14" fill="#8fd3ff" stroke="#9aa5b1"/>',
            '<rect x="36" y="33" width="20" height="25" fill="#bfe6ff" stroke="#9aa5b1"/><path d="M46 33v25" stroke="#9aa5b1"/>',
            '<path d="M9 50h3l2 6h9l2-5H13" stroke="#5b6470" stroke-width="1.5" fill="none"/><circle cx="15" cy="57.5" r="1.3" fill="#5b6470"/><circle cx="22" cy="57.5" r="1.3" fill="#5b6470"/>',
        ),
    ),
    "wirtshaus": (
        "Wirtshaus",
        svg(
            "Wirtshaus mit Schild",
            GRASS,
            '<rect x="8" y="26" width="46" height="32" fill="#f3ead8"/>',
            '<path d="M4 28l27-18 27 18z" fill="#8a5a44"/>',
            '<path d="M8 40h46" stroke="#8a5a44" stroke-width="2"/>',
            window(12, 30, 8, 7, "#8a5a44"),
            window(42, 30, 8, 7, "#8a5a44"),
            window(12, 45, 8, 7, "#8a5a44"),
            door(27, 44, 9, 14, "#7a4a26"),
            '<path d="M54 30h7" stroke="#3a2a20" stroke-width="1.5"/><rect x="51" y="32" width="10" height="11" rx="1" fill="#7a4a26"/>',
            '<path d="M54 35h4v6h-4z" fill="#ffc21a"/><path d="M54 35h4v1.5h-4z" fill="#fff"/><path d="M58 36.5h1.4v3H58" stroke="#fff" fill="none"/>',
            '<rect x="42" y="45" width="8" height="7" fill="#fff" stroke="#8a5a44"/><path d="M42 48h8" stroke="#e8463a" stroke-width="2"/>',
        ),
    ),
    "bahnhof": (
        "Bahnhof",
        svg(
            "Bahnhof mit Uhr",
            '<rect x="2" y="56" width="60" height="7" rx="1" fill="#9aa5b1"/>',
            '<path d="M2 60h60" stroke="#5b6470" stroke-width="1.5"/>',
            '<rect x="8" y="24" width="48" height="32" fill="#f2d7b0"/>',
            '<path d="M4 26l8-12h40l8 12z" fill="#6b4a3a"/>',
            sign(18, 27, 28, "BAHNHOF", "#2f6fd6", "#fff", 5),
            '<circle cx="32" cy="9" r="5" fill="#fff" stroke="#3a2a20" stroke-width="1.5"/><path d="M32 6v3h2.5" stroke="#3a2a20" stroke-width="1.2" fill="none"/>',
            '<path d="M12 56v-10a4 4 0 0 1 8 0v10zM44 56v-10a4 4 0 0 1 8 0v10z" fill="#8fd3ff" stroke="#fff"/>',
            '<path d="M27 56V44a5 5 0 0 1 10 0v12z" fill="#8b5a2b"/>',
        ),
    ),
    "arztpraxis": (
        "Arztpraxis",
        svg(
            "Arztpraxis mit rotem Kreuz",
            GRASS,
            '<rect x="10" y="16" width="44" height="42" fill="#fff" stroke="#d5d9df"/>',
            '<rect x="8" y="12" width="48" height="6" fill="#8fd3ff"/>',
            '<rect x="26" y="21" width="12" height="12" rx="2" fill="#fff" stroke="#e8463a"/><path d="M32 23v8M28 27h8" stroke="#e8463a" stroke-width="3.2"/>',
            window(14, 22),
            window(42, 22),
            window(14, 38),
            window(42, 38),
            '<rect x="27" y="40" width="10" height="18" fill="#8fd3ff" stroke="#9aa5b1"/><path d="M32 40v18" stroke="#9aa5b1"/>',
        ),
    ),
    "feuerwehrhaus": (
        "Feuerwehrhaus",
        svg(
            "Feuerwehrhaus mit Tor und Schlauchturm",
            GRASS,
            '<rect x="42" y="8" width="14" height="50" fill="#e8463a"/><path d="M40 10l9-7 9 7z" fill="#7a2a20"/>',
            window(45, 14, 8, 7),
            '<rect x="4" y="24" width="40" height="34" fill="#f15a4a"/><path d="M2 26l2-4h40l2 4z" fill="#7a2a20"/>',
            sign(9, 27, 30, "FEUERWEHR", "#fff", "#c5322a", 4.5),
            '<rect x="9" y="38" width="30" height="20" fill="#d9e1e8"/>',
            '<path d="M9 43h30M9 48h30M9 53h30" stroke="#9aa5b1" stroke-width="1.2"/>',
        ),
    ),
    "polizei": (
        "Polizeistation",
        svg(
            "Polizeistation mit blauem Licht",
            GRASS,
            '<rect x="6" y="22" width="52" height="36" fill="#eef1f5" stroke="#c9d0d8"/>',
            '<rect x="4" y="18" width="56" height="6" fill="#2c3e66"/>',
            sign(16, 26, 32, "POLIZEI", "#2c3e66", "#fff", 5.5),
            '<rect x="29" y="8" width="6" height="10" rx="2" fill="#3fa9ff"/><path d="M26 10l-3-2M38 10l3-2M25 14h-3M39 14h3" stroke="#3fa9ff" stroke-width="1.4"/>',
            window(10, 38),
            window(46, 38),
            '<rect x="26" y="40" width="12" height="18" fill="#2c3e66"/><path d="M32 40v18" stroke="#8fd3ff"/>',
        ),
    ),
    "rathaus": (
        "Rathaus",
        svg(
            "Rathaus mit Säulen",
            GRASS,
            '<rect x="6" y="24" width="52" height="34" fill="#f3ead8"/>',
            '<path d="M3 26L32 8l29 18z" fill="#c9a04a"/><path d="M14 23L32 12l18 11z" fill="#f3ead8"/>',
            '<circle cx="32" cy="18" r="3" fill="#fff" stroke="#c9a04a"/>',
            '<rect x="3" y="54" width="58" height="4" fill="#d5cbb5"/>',
            "".join(
                f'<rect x="{x}" y="28" width="4" height="26" fill="#fff" stroke="#d5cbb5"/>'
                for x in (10, 18, 42, 50)
            ),
            door(27, 40, 10, 14, "#8b5a2b"),
            '<path d="M32 8V0" stroke="#5b6470" stroke-width="1.2"/><path d="M32 0h7v2.5h-7z" fill="#e8463a"/><path d="M32 2.5h7v2.5h-7z" fill="#fff"/><path d="M32 5h7v2.5h-7z" fill="#e8463a"/>',
        ),
    ),
    "baeckerei": (
        "Bäckerei",
        svg(
            "Bäckerei mit Brezel",
            GRASS,
            '<rect x="8" y="20" width="48" height="38" fill="#ffe7c2"/>',
            '<path d="M4 22l6-10h44l6 10z" fill="#a0522d"/>',
            '<path d="M8 30h48v5H8z" fill="#e8463a"/><path d="M8 30l4 5 4-5 4 5 4-5 4 5 4-5 4 5 4-5 4 5 4-5 4 5 4-5" fill="#fff"/>',
            '<rect x="12" y="38" width="22" height="14" fill="#bfe6ff" stroke="#a0522d" stroke-width="1.5"/>',
            '<ellipse cx="18" cy="49" rx="4" ry="2.5" fill="#d28a3c"/><ellipse cx="27" cy="49" rx="4" ry="2.5" fill="#c47a30"/>',
            door(39, 40, 10, 18, "#a0522d"),
            '<path d="M32 26c-6 0-8-8-3-8c3 0 3 4 3 4s0-4 3-4c5 0 3 8-3 8zM29 21l6 4M35 21l-6 4" stroke="#c47a30" stroke-width="2" fill="none" stroke-linecap="round"/>',
        ),
    ),
    "hochhaus": (
        "Hochhaus",
        svg(
            "Hochhaus mit vielen Fenstern",
            GRASS,
            '<rect x="18" y="4" width="28" height="54" fill="#9aa5b1"/>',
            '<rect x="16" y="2" width="32" height="4" fill="#5b6470"/>',
            "".join(
                f'<rect x="{x}" y="{y}" width="5" height="5" fill="{"#ffe08a" if (x + y) % 3 == 0 else "#8fd3ff"}"/>'
                for x in (21, 29.5, 38)
                for y in (9, 17, 25, 33, 41)
            ),
            '<rect x="28" y="49" width="8" height="9" fill="#3d4b63"/>',
        ),
    ),
    "schwimmbad": (
        "Schwimmbad",
        svg(
            "Freibad mit Sprungturm",
            GRASS,
            '<rect x="4" y="40" width="56" height="16" rx="3" fill="#eef1f5"/>',
            '<rect x="8" y="43" width="48" height="10" rx="2" fill="#3fa9ff"/>',
            '<path d="M10 48c3-2 5-2 8 0s5 2 8 0 5-2 8 0 5 2 8 0 5-2 8 0 4 2 6 0" stroke="#bfe6ff" stroke-width="1.5" fill="none"/>',
            '<path d="M12 40V18M18 40V18M12 24h6M12 30h6M12 36h6" stroke="#5b6470" stroke-width="1.6"/>',
            '<path d="M15 18h20" stroke="#2f6fd6" stroke-width="3"/>',
            '<circle cx="47" cy="46" r="4" fill="none" stroke="#e8463a" stroke-width="2.5"/><path d="M44 46h6M47 43v6" stroke="#fff" stroke-width="1.5"/>',
            '<path d="M42 40V12" stroke="#8a5a44" stroke-width="1.5"/><path d="M30 14a12 6 0 0 1 24 0z" fill="#ffd23f"/><path d="M36 14a6 6 0 0 1 12 0" fill="#e8463a"/>',
        ),
    ),
    "bibliothek": (
        "Bücherei",
        svg(
            "Bücherei mit Buch-Schild",
            GRASS,
            '<rect x="8" y="22" width="48" height="36" fill="#cfe3c4"/>',
            '<path d="M4 24L32 8l28 16z" fill="#2fa36b"/>',
            '<path d="M22 28c4-2 8-2 10 0c2-2 6-2 10 0v9c-4-2-8-2-10 0c-2-2-6-2-10 0z" fill="#fff" stroke="#2f6fd6" stroke-width="1.3"/><path d="M32 28v9" stroke="#2f6fd6" stroke-width="1.3"/>',
            '<rect x="12" y="40" width="14" height="14" fill="#8fd3ff" stroke="#fff" stroke-width="1.5"/>',
            "".join(
                f'<rect x="{x}" y="46" width="2.4" height="8" fill="{c}"/>'
                for x, c in [
                    (13, "#e8463a"),
                    (15.6, "#ffc21a"),
                    (18.2, "#2f6fd6"),
                    (20.8, "#8e5bd6"),
                    (23.4, "#2fa36b"),
                ]
            ),
            door(38, 42, 10, 16, "#2f6fd6"),
        ),
    ),
    "burg": (
        "Burg",
        svg(
            "Burg mit Türmen und Fahne",
            GRASS,
            '<path d="M6 58V22h4v-4h4v4h4v-4h4v4h0V58z" fill="#b8b2a7"/>',
            '<path d="M42 58V22h4v-4h4v4h4v-4h4v4V58z" fill="#b8b2a7"/>',
            '<path d="M18 58V32h4v-4h4v4h4v-4h4v4h4v-4h4v4h0V58z" fill="#cfc9be"/>',
            '<path d="M26 58V48a6 6 0 0 1 12 0v10z" fill="#7a4a26"/><path d="M26 50h12M26 54h12M30 44v14M34 44v14" stroke="#5a3522" stroke-width="1"/>',
            '<rect x="12" y="30" width="4" height="7" rx="2" fill="#3a2a20"/><rect x="48" y="30" width="4" height="7" rx="2" fill="#3a2a20"/>',
            '<path d="M50 18V4" stroke="#5b6470" stroke-width="1.2"/><path d="M50 4l9 3-9 3z" fill="#e8463a"/>',
            '<path d="M14 18V6" stroke="#5b6470" stroke-width="1.2"/><path d="M14 6l9 3-9 3z" fill="#2f6fd6"/>',
        ),
    ),
    "tankstelle": (
        "Tankstelle",
        svg(
            "Tankstelle mit Zapfsäule",
            GRASS,
            '<rect x="4" y="12" width="56" height="7" fill="#2fa36b"/><path d="M4 19h56" stroke="#ffd23f" stroke-width="2"/>',
            '<path d="M10 20v38M54 20v38" stroke="#c9d0d8" stroke-width="3"/>',
            '<rect x="22" y="30" width="14" height="28" rx="2" fill="#e8463a"/>',
            '<rect x="25" y="34" width="8" height="6" fill="#bfe6ff"/>',
            '<path d="M36 40h3c2 0 2 2 2 4v8c0 2 2 2 2 0v-14l-2-3" stroke="#3a2a20" stroke-width="1.6" fill="none"/>',
            '<rect x="26" y="44" width="6" height="4" fill="#fff"/>',
        ),
    ),
    "eisgeschaeft": (
        "Eisgeschäft",
        svg(
            "Eisgeschäft mit Markise und Eistüte",
            GRASS,
            '<rect x="8" y="22" width="48" height="36" fill="#fff3d6"/>',
            '<path d="M6 22h52l-3 10H9z" fill="#ff6fa8"/>',
            '<path d="M14 22l-2 10M23 22l-1 10M32 22v10M41 22l1 10M50 22l2 10" stroke="#fff" stroke-width="3"/>',
            '<rect x="12" y="36" width="24" height="16" fill="#bfe6ff" stroke="#ff6fa8" stroke-width="1.5"/>',
            door(41, 40, 10, 18, "#2fb4a5"),
            '<path d="M28 18L32 4l4 14z" fill="#e9c46a"/><circle cx="32" cy="4" r="4" fill="#ffb3d1"/><circle cx="29" cy="1.5" r="2.5" fill="#8b5a2b"/><circle cx="35" cy="1.5" r="2.5" fill="#fff3a8"/>',
            '<path d="M18 48c0-5 3-6 4-6s4 1 4 6z" fill="#8fd3ff"/>',
        ),
    ),
    "stadion": (
        "Sportplatz-Tribüne",
        svg(
            "Tribüne am Sportplatz mit Flutlicht",
            '<rect x="2" y="50" width="60" height="13" rx="2" fill="#5fb85a"/>',
            '<path d="M8 56h48" stroke="#fff" stroke-width="1.5"/><circle cx="32" cy="56" r="3" fill="none" stroke="#fff" stroke-width="1.2"/>',
            '<path d="M8 50V30l48-8v28z" fill="#3d6fb0"/>',
            '<path d="M8 36l48-7M8 42l48-6M8 48l48-5" stroke="#fff" stroke-opacity=".6" stroke-width="1.5"/>',
            '<path d="M4 30l54-10" stroke="#2c3e66" stroke-width="3"/>',
            '<path d="M5 50V8M59 50V4" stroke="#5b6470" stroke-width="1.6"/>',
            '<rect x="1" y="4" width="8" height="5" rx="1" fill="#fff3a8" stroke="#5b6470"/><rect x="55" y="0.5" width="8" height="5" rx="1" fill="#fff3a8" stroke="#5b6470"/>',
            '<circle cx="44" cy="58" r="2.5" fill="#fff" stroke="#3a2a20" stroke-width=".8"/>',
        ),
    ),
    "kiosk": (
        "Kiosk",
        svg(
            "Kiosk mit Zeitungen",
            GRASS,
            '<rect x="12" y="22" width="40" height="36" fill="#2fb4a5"/>',
            '<path d="M8 22l24-12 24 12z" fill="#2c7d73"/>',
            '<rect x="16" y="28" width="32" height="14" fill="#bfe6ff" stroke="#fff" stroke-width="1.5"/>',
            '<rect x="14" y="42" width="36" height="4" fill="#fff"/>',
            '<rect x="18" y="47" width="8" height="10" fill="#fff" stroke="#9aa5b1"/><path d="M19.5 50h5M19.5 52.5h5M19.5 55h3" stroke="#3a2a20" stroke-width=".8"/>',
            '<rect x="38" y="47" width="8" height="10" fill="#ffd23f" stroke="#9aa5b1"/>',
            '<circle cx="27" cy="34" r="3" fill="#ff6fa8"/><circle cx="35" cy="35" r="3" fill="#ffd23f"/>',
        ),
    ),
    "garage": (
        "Garage",
        svg(
            "Garage mit Auto",
            GRASS,
            '<rect x="8" y="24" width="48" height="34" fill="#e2dccf"/>',
            '<path d="M4 26l28-12 28 12z" fill="#5b6470"/>',
            '<rect x="13" y="32" width="38" height="26" fill="#3d4b63"/>',
            '<path d="M18 52l3-7h20l3 7z" fill="#e8463a"/><rect x="16" y="51" width="30" height="5" rx="2" fill="#e8463a"/>',
            '<path d="M23 46h7v-.5M33 46h7" stroke="#bfe6ff" stroke-width="2"/>',
            '<circle cx="22" cy="57" r="2.5" fill="#1f1a17"/><circle cx="40" cy="57" r="2.5" fill="#1f1a17"/>',
            '<rect x="13" y="32" width="38" height="5" fill="#9aa5b1"/><path d="M13 35h38" stroke="#5b6470"/>',
        ),
    ),
}


def main():
    written = []
    for name, (label, args) in FACES.items():
        (IMG / f"{name}.svg").write_text(face(label, **args), encoding="utf-8")
        written.append((name, label, "Menschen"))
    for name, (label, picture) in BUILDINGS.items():
        (IMG / f"{name}.svg").write_text(picture, encoding="utf-8")
        written.append((name, label, "Orte"))

    listing = [
        {
            "token": f":{name}:",
            "src": f"img/{name}.svg",
            "label": label,
            "group": "Menschen",
        }
        for name, label in HANDMADE.items()
    ]
    listing += [
        {"token": f":{name}:", "src": f"img/{name}.svg", "label": label, "group": group}
        for name, label, group in written
    ]
    lines = ",\n".join(
        "  " + json.dumps(entry, ensure_ascii=False) for entry in listing
    )
    (IMG / "pictures.js").write_text(
        "// Generated by scripts/build_pictures.py – do not edit by hand.\n"
        "// Own pictures: token, image file, German name and picker group.\n"
        f"const PICTURE_LIST = [\n{lines}\n];\n",
        encoding="utf-8",
    )
    print(
        f"{len(FACES)} Gesichter, {len(BUILDINGS)} Gebäude, {len(listing)} Bilder in img/pictures.js"
    )


if __name__ == "__main__":
    main()
