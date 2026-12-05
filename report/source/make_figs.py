# Paper figures. All numbers are copied from RESULTS_v2_final_3seeds.md (E3 3 seeds, E8b, E9).
import cv2, numpy as np, matplotlib
matplotlib.use('Agg'); import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch, FancyArrowPatch
import sys; OUT = sys.argv[1]
plt.rcParams.update({'font.family': 'serif', 'font.serif': ['Times New Roman', 'DejaVu Serif'], 'font.size': 8, 'axes.edgecolor': '#888', 'axes.labelcolor': '#222', 'xtick.color': '#444', 'ytick.color': '#444'})
BLUE, ORANGE, AQUA, GRAY, INK = '#257de0', '#f47230', '#00b894', '#9c9c9c', '#222222'

# ---------- Fig 1: method ----------
fig, ax = plt.subplots(figsize=(3.45, 2.35)); ax.set_xlim(-5, 100); ax.set_ylim(0, 66); ax.axis('off')
def box(x, y, w, h, t, fc='#f4f7fb', ec='#5a6b80', bold=False):
    ax.add_patch(FancyBboxPatch((x, y), w, h, boxstyle='round,pad=0.4,rounding_size=1.5', fc=fc, ec=ec, lw=0.8))
    ax.text(x + w / 2, y + h / 2, t, ha='center', va='center', fontsize=6.6, color=INK, weight='bold' if bold else 'normal', linespacing=1.15)
def arr(x0, y0, x1, y1, c='#5a6b80', ls='-'):
    ax.add_patch(FancyArrowPatch((x0, y0), (x1, y1), arrowstyle='-|>', mutation_scale=7, lw=0.8, color=c, linestyle=ls))
box(1, 50, 30, 13, '16-frame clip\n7.5 fps, about 2.1 s')
box(1, 30, 30, 12, '8 context frames\n(about 1.07 s)')
box(1, 4, 30, 12, '8 future frames')
arr(16, 50, 16, 42.5); ax.plot([1, -3, -3], [56.5, 56.5, 10], color='#5a6b80', lw=0.8); arr(-3, 10, 0.5, 10)
box(38, 30, 26, 12, 'Frozen V-JEPA 2\nViT-L (326 M)', fc='#e8eef7')
box(38, 4, 26, 12, 'Frozen encoder\n(16-frame pass)', fc='#e8eef7')
arr(31.5, 36, 37.5, 36); arr(31.5, 10, 37.5, 10)
box(68, 46, 31, 14, 'Latent predictor\n4-layer transformer\n7.9 M parameters', fc='#fdeee6', ec=ORANGE)
arr(56, 42.5, 69.5, 46); ax.text(40, 47, 'context tokens (4 x 64)', fontsize=5.6, color='#444')
box(70, 22, 29, 12, 'predicted future\ntokens (4 x 64)')
box(70, 4, 29, 12, 'target future\ntokens (4 x 64)')
arr(84.5, 45.5, 84.5, 34.5); arr(64.5, 10, 69.5, 10)
ax.text(82.5, 19, 'Smooth-L1 loss (LayerNorm space)', fontsize=5.6, color=ORANGE, va='center', ha='right')
ax.plot([84.5, 84.5], [21.5, 16.5], color=ORANGE, lw=0.8, ls='--')
plt.savefig(f'{OUT}/fig1_method.png', dpi=300, bbox_inches='tight'); plt.close()

# ---------- Fig 2: example frames ----------
rows = [('D:/research_data/subset_v2/unstructured/d00089__c792140', 'IDD'),
        ('D:/research_data/subset_v2/unstructured/d00066__c070130', 'IDD'),
        ('D:/research_data/subset_v2/structured/k0926_0093__w0', 'KITTI')]
fig, axs = plt.subplots(3, 3, figsize=(3.45, 2.2))
for i, (d, lab) in enumerate(rows):
    for j, k in enumerate((0, 7, 15)):
        im = cv2.cvtColor(cv2.imread(f'{d}/{k:06d}.jpg'), cv2.COLOR_BGR2RGB); h, w = im.shape[:2]; tw = int(h * 16 / 9)
        if w > tw: im = im[:, (w - tw) // 2:(w - tw) // 2 + tw]
        a = axs[i, j]; a.imshow(im); a.set_xticks([]); a.set_yticks([])
        for s in a.spines.values(): s.set_visible(False)
        if i == 0: a.set_title(['frame 1 (context)', 'frame 8 (last context)', 'frame 16 (future)'][j], fontsize=6.5, pad=2)
        if j == 0: a.set_ylabel(lab, fontsize=6.2, labelpad=2)
plt.subplots_adjust(wspace=0.03, hspace=0.06)
plt.savefig(f'{OUT}/fig2_examples.png', dpi=300, bbox_inches='tight'); plt.close()

# ---------- Fig 3: E9 data scaling (predictor vs ridge) ----------
n = np.array([100, 200, 401])
E9 = {'All drives (27)': {'Latent predictor': ([.3368, .3123, .2967], [.3271, .3039, .2885], [.3472, .3214, .3058]),
                          'Ridge (linear)': ([.3141, .3058, .2998], [.3072, .2991, .2933], [.3214, .3130, .3065])},
      'IDD drives (20)': {'Latent predictor': ([.3340, .3085, .2916], [.3245, .3007, .2844], [.3447, .3172, .2993]),
                          'Ridge (linear)': ([.3110, .3025, .2966], [.3037, .2955, .2899], [.3187, .3098, .3037])}}
fig, axs = plt.subplots(1, 2, figsize=(3.45, 1.85), sharey=True)
for a, (title, d) in zip(axs, E9.items()):
    for (m, (mu, lo, hi)), c, mk, ls in zip(d.items(), (BLUE, ORANGE), ('o', 's'), ('-', '--')):
        mu, lo, hi = map(np.array, (mu, lo, hi))
        a.errorbar(n, mu, yerr=[mu - lo, hi - mu], color=c, marker=mk, ms=4, lw=1.4, ls=ls, capsize=2, elinewidth=0.8, label=m)
    a.set_title(title, fontsize=7.5, pad=3); a.set_xticks(n); a.grid(axis='y', color='#e6e6e6', lw=0.6); a.set_axisbelow(True)
    for s in ('top', 'right'): a.spines[s].set_visible(False)
    a.set_xlabel('training clips', fontsize=7)
axs[0].set_ylabel('test L-MSE (lower is better)', fontsize=7)
axs[0].legend(fontsize=6, frameon=False, loc='upper right')
axs[1].annotate('+1.7%', xy=(401, .2916), xytext=(270, .284), fontsize=6, color=INK, arrowprops=dict(arrowstyle='-', color='#888', lw=0.6))
axs[0].annotate('-7.2%', xy=(100, .3368), xytext=(150, .338), fontsize=6, color=INK, arrowprops=dict(arrowstyle='-', color='#888', lw=0.6))
plt.tight_layout(pad=0.3); plt.savefig(f'{OUT}/fig3_scaling.png', dpi=300, bbox_inches='tight'); plt.close()

# ---------- Fig 4: motion-direction probes vs tracker (E3 + E8b, all drives) ----------
P = [('Tracker + true future latent (E8b)', .805, .765, .850, AQUA),
     ('Constant-velocity tracker (no learning)', .798, .764, .840, AQUA),
     ('ctx_last (original pooling)', .741, .649, .817, BLUE),
     ('ctx_last + predicted (original pooling)', .738, .672, .796, BLUE),
     ('ctx_last + true future (oracle)', .659, .584, .734, BLUE),
     ('ctx_last (grown box)', .650, .552, .736, BLUE),
     ('ctx_last + predicted (grown box)', .648, .555, .735, BLUE),
     ('Box position only', .554, .468, .628, GRAY)]
fig, ax = plt.subplots(figsize=(3.45, 2.1)); y = np.arange(len(P))[::-1]
for yi, (lab, m, lo, hi, c) in zip(y, P):
    ax.barh(yi, m, height=0.62, color=c, edgecolor='white', lw=1)
    ax.plot([lo, hi], [yi, yi], color=INK, lw=0.8); ax.text(hi + 0.008, yi, f'{m:.3f}', va='center', fontsize=6, color=INK)
ax.axvline(.397, color='#666', lw=0.8, ls=':'); ax.text(.400, len(P) - 0.45, 'majority class', fontsize=5.8, color='#444')
ax.set_yticks(y); ax.set_yticklabels([p[0] for p in P], fontsize=6.3); ax.set_xlim(.3, .92)
ax.set_xlabel('accuracy, left / straight / right (504 clips, 24 drives)', fontsize=6.8)
for s in ('top', 'right'): ax.spines[s].set_visible(False)
from matplotlib.patches import Patch
ax.legend(handles=[Patch(color=AQUA, label='uses tracker'), Patch(color=BLUE, label='latent features'), Patch(color=GRAY, label='no latent')],
          fontsize=5.8, frameon=False, loc='upper center', bbox_to_anchor=(0.32, -0.2), ncol=3)
plt.tight_layout(pad=0.3); plt.savefig(f'{OUT}/fig4_probes.png', dpi=300, bbox_inches='tight'); plt.close()
print('ok')
