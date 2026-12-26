# Puts src/app/app.css on the design tokens (see DESIGN.md): adds the :root token block and
# replaces raw colours, font sizes, weights, radii and shadows with the nearest token.
# Safe to run again: values already on a token are left alone.
# Usage: python3 tools/tokens.py
import os, re

CSS = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'app', 'app.css')

ROOT = """/* ---------- design tokens: the only values new styles may use (DESIGN.md) ---------- */
:root{
  /* text: warm greys, so type, paper and the map's land belong together */
  --ink:#1b1a19;--ink-2:#3b3936;--ink-3:#54514d;--muted:#6c6863;--faint:#a19d97;
  /* surfaces and lines */
  --bg:#fff;--bg-subtle:#faf9f7;--bg-muted:#f4f2ef;--line-soft:#eeece8;--line:#e4e1dc;--line-strong:#d0ccc5;
  /* accent (the trip orange) and states */
  --accent:#E8590C;--accent-ink:#C2410C;--accent-soft:#FFF7ED;--accent-tint:#FFEDD5;
  --link:#1D4ED8;--ok:#16A34A;--ok-ink:#15803D;--ok-soft:#DCFCE7;--warn-ink:#92400E;--warn-soft:#FEF3C7;--bad:#DC2626;--bad-ink:#B91C1C;--bad-soft:#FEE2E2;
  /* type: one scale, four weights */
  --fs-11:11px;--fs-12:12px;--fs-13:13px;--fs-15:15px;--fs-20:20px;--fs-28:28px;--fs-44:44px;--fs-72:72px;
  --fw-regular:400;--fw-medium:500;--fw-semibold:550;--fw-bold:600;--fw-heavy:650;
  /* space: a 4 px grid */
  --sp-1:4px;--sp-2:8px;--sp-3:12px;--sp-4:16px;--sp-5:20px;--sp-6:24px;--sp-8:32px;--sp-10:40px;
  /* corners */
  --r-xs:4px;--r-sm:8px;--r-md:12px;--r-lg:18px;--r-xl:24px;--r-pill:999px;
  /* elevation: resting card, floating control, popover / sheet */
  --sh-1:0 1px 2px rgba(27,26,25,.05),0 1px 3px rgba(27,26,25,.08);--sh-2:0 1px 3px rgba(27,26,25,.08),0 4px 14px rgba(27,26,25,.1);--sh-3:0 2px 6px rgba(27,26,25,.06),0 16px 40px rgba(27,26,25,.16);
  /* keyboard focus, the field or thing you are on, and the dimmed page behind a sheet */
  --focus:2px solid var(--accent-ink);--sel:2px solid var(--ink);--scrim:rgba(27,26,25,.42);
  /* drawn once, used by every list field and every photo that has not come */
  --chev:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' fill='none' stroke='%236c6863' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M3.5 5.5L7 9l3.5-3.5'/%3E%3C/svg%3E");--blank:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg'/%3E");
  /* motion */
  --ease:cubic-bezier(.2,.8,.2,1);--ease-spring:cubic-bezier(.3,1.4,.5,1);--dur-1:120ms;--dur-2:200ms;--dur-3:320ms;--dur-4:560ms;--dur-loop:1.4s;
}
"""

# colour -> token; near-identical greys fold into the nearest step
COLORS = {
    '#1b1a19': 'ink', '#3b3936': 'ink-2', '#54514d': 'ink-3', '#6c6863': 'muted', '#a19d97': 'faint',
    '#faf9f7': 'bg-subtle', '#f4f2ef': 'bg-muted', '#eeece8': 'line-soft', '#e4e1dc': 'line', '#d0ccc5': 'line-strong',
    # the cool greys used before Dec 2026 fold into the same steps
    '#111827': 'ink', '#1f2937': 'ink', '#111': 'ink',
    '#374151': 'ink-2', '#4b5563': 'ink-3', '#6b7280': 'muted', '#9ca3af': 'faint',
    '#fff': 'bg', '#ffffff': 'bg',
    '#f7f8fa': 'bg-subtle', '#f6f7f9': 'bg-subtle', '#f5f6f8': 'bg-subtle', '#f5f6f7': 'bg-subtle', '#fafafb': 'bg-subtle', '#f4f5f7': 'bg-subtle',
    '#f3f4f6': 'bg-muted', '#f1f2f4': 'bg-muted', '#f1f3f6': 'bg-muted', '#f0f1f3': 'bg-muted',
    '#eceef1': 'line-soft', '#edeff2': 'line-soft', '#eef0f2': 'line-soft', '#eef0f3': 'line-soft',
    '#e5e7eb': 'line', '#d1d5db': 'line-strong',
    '#e8590c': 'accent', '#c2410c': 'accent-ink', '#fff7ed': 'accent-soft', '#fff8f3': 'accent-soft', '#fff4ec': 'accent-soft', '#ffedd5': 'accent-tint',
    '#1d4ed8': 'link', '#16a34a': 'ok', '#15803d': 'ok-ink', '#dcfce7': 'ok-soft', '#92400e': 'warn-ink', '#fef3c7': 'warn-soft',
    '#dc2626': 'bad', '#b91c1c': 'bad-ink', '#fee2e2': 'bad-soft',
}
FS = [11, 12, 13, 15, 20, 28, 44, 72]
RADII = [(3.01, None), (5.01, 'xs'), (9.01, 'sm'), (13.01, 'md'), (18.01, 'lg'), (24.01, 'xl')]  # up to the bound -> token; <=3 px stays (hairline geometry)


def near_fs(v):
    v = float(v)
    return min(FS, key=lambda s: (abs(s - v), -s))  # ties round up: 12.5 -> 13


def radius(m):
    v = float(m.group(1))
    if v >= 999: return 'border-radius:var(--r-pill)'
    for bound, tok in RADII:
        if v <= bound:
            return m.group(0) if tok is None else f'border-radius:var(--r-{tok})'
    return m.group(0)


def shadow(m):
    val = m.group(1).strip()
    if 'inset' in val or ',' in re.sub(r'rgba?\([^)]*\)', '', val) or 'var(' in val or val == 'none':
        return m.group(0)  # rings, insets and layered shadows are drawn on purpose
    p = re.match(r'0 (-?\d+)px (\d+)px(?: \d+px)? rgba\((?:16,24,40|0,0,0),\.?(\d+)\)$', val)
    if not p or int(p.group(1)) < 0:
        return m.group(0)
    blur = int(p.group(2))
    tok = 1 if blur <= 4 else 2 if blur <= 12 else 3
    return f'box-shadow:var(--sh-{tok})'


def run():
    s = open(CSS, encoding='utf-8').read()
    s = re.sub(r'/\* -+ design tokens.*?\n}\n', '', s, flags=re.S)
    n0 = len(s)
    # a font's own description cannot use variables: set it aside while the values fold
    faces = re.findall(r'@font-face\{[^}]*\}', s)
    for i, f in enumerate(faces): s = s.replace(f, f'@@FACE{i}@@')
    # colours: only plain hex values in declarations, never inside url() or the token block
    def col(m):
        tok = COLORS.get(m.group(0).lower())
        return f'var(--{tok})' if tok else m.group(0)
    s = re.sub(r'#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b(?![0-9a-fA-F])', col, s)
    s = re.sub(r'font-size:([0-9.]+)px', lambda m: f'font-size:var(--fs-{near_fs(m.group(1))})', s)
    W = {'400': 'regular', '500': 'medium', '600': 'semibold', '650': 'semibold', '700': 'bold', '800': 'heavy'}
    s = re.sub(r'font:(\d{3}) ([0-9.]+)px', lambda m: f'font:var(--fw-{W.get(m.group(1), "medium")}) var(--fs-{near_fs(m.group(2))})', s)
    s = re.sub(r'font-weight:650', 'font-weight:600', s)
    s = re.sub(r'font-weight:(400|500|600|700|800)\b', lambda m: 'font-weight:var(--fw-' + {'400': 'regular', '500': 'medium', '600': 'semibold', '700': 'bold', '800': 'heavy'}[m.group(1)] + ')', s)
    s = re.sub(r'border-radius:([0-9.]+)px(?=[;}!])', radius, s)
    s = re.sub(r'box-shadow:([^;}!]+)', shadow, s)
    for i, f in enumerate(faces): s = s.replace(f'@@FACE{i}@@', f)
    s = ROOT + s
    open(CSS, 'w', encoding='utf-8').write(s)
    print('app.css', n0, '->', len(s), 'bytes')


if __name__ == '__main__':
    run()
