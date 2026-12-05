// IEEE-style two-column research paper. All numbers come from RESULTS_v2_final_3seeds.md.
const fs = require('fs');
const path = require('path');
const {
  Document, Packer, Paragraph, TextRun, ImageRun, Table, TableRow, TableCell, AlignmentType,
  WidthType, BorderStyle, SectionType, LevelFormat, VerticalAlign, ShadingType,
} = require('docx');

const PROJ = process.argv[2];
const FIG = path.join(PROJ, 'figures');
const OUT = path.join(PROJ, 'Research_Paper_VJEPA_Traffic_IEEE.docx');
const F = 'Times New Roman';
const COLW = 5040; // column width in DXA: (12240 - 2*900 - 360) / 2

// ---------- text helpers ----------
// inline markup: *italic*, **bold**
function runs(text, base = {}) {
  const out = [];
  const re = /(\*\*[^*]+\*\*|\*[^*]+\*)/g;
  let last = 0, m;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) out.push(new TextRun({ text: text.slice(last, m.index), font: F, ...base }));
    const t = m[0];
    if (t.startsWith('**')) out.push(new TextRun({ text: t.slice(2, -2), font: F, ...base, bold: true }));
    else out.push(new TextRun({ text: t.slice(1, -1), font: F, ...base, italics: true }));
    last = m.index + t.length;
  }
  if (last < text.length) out.push(new TextRun({ text: text.slice(last), font: F, ...base }));
  return out;
}
const P = (text, opt = {}) => new Paragraph({
  children: runs(text, { size: 20 }), alignment: AlignmentType.JUSTIFIED,
  indent: opt.noIndent ? undefined : { firstLine: 245 }, spacing: { after: 0, line: 240 }, ...opt.para,
});
const H1 = (num, text) => new Paragraph({
  children: [new TextRun({ text: `${num}. ${text}`, font: F, size: 20, smallCaps: true })],
  alignment: AlignmentType.CENTER, spacing: { before: 200, after: 100 }, keepNext: true,
});
const H2 = (letter, text) => new Paragraph({
  children: [new TextRun({ text: `${letter}. ${text}`, font: F, size: 20, italics: true })],
  spacing: { before: 120, after: 60 }, keepNext: true,
});
const BUL = (text) => new Paragraph({
  children: runs(text, { size: 20 }), alignment: AlignmentType.JUSTIFIED,
  numbering: { reference: 'contrib', level: 0 }, spacing: { after: 0, line: 240 },
});

function pngSize(file) {
  const b = fs.readFileSync(file);
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20), data: b };
}
function figure(file, caption) {
  const { w, h, data } = pngSize(path.join(FIG, file));
  const W = 326; // px at 96 dpi = 3.4 in
  return [
    new Paragraph({
      children: [new ImageRun({ type: 'png', data, transformation: { width: W, height: Math.round(W * h / w) },
        altText: { title: caption.split('.')[0], description: caption, name: file } })],
      alignment: AlignmentType.CENTER, spacing: { before: 120, after: 40 }, keepNext: true,
    }),
    new Paragraph({ children: runs(caption, { size: 16 }), alignment: AlignmentType.JUSTIFIED, spacing: { after: 160 } }),
  ];
}

// ---------- tables ----------
const thin = { style: BorderStyle.SINGLE, size: 4, color: '000000' };
const none = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
function table(title, num, header, rows, widths, note) {
  const mk = (cells, isHead, isLast) => new TableRow({
    tableHeader: isHead,
    children: cells.map((c, i) => new TableCell({
      width: { size: widths[i], type: WidthType.DXA },
      margins: { top: 30, bottom: 30, left: 60, right: 60 },
      verticalAlign: VerticalAlign.CENTER,
      borders: { top: isHead ? thin : none, bottom: (isHead || isLast) ? thin : none, left: none, right: none },
      children: [new Paragraph({ children: runs(c, { size: 15, bold: isHead }), alignment: i === 0 ? AlignmentType.LEFT : AlignmentType.CENTER })],
    })),
  });
  const out = [
    new Paragraph({ children: [new TextRun({ text: `TABLE ${num}`, font: F, size: 16 })], alignment: AlignmentType.CENTER, spacing: { before: 160, after: 0 }, keepNext: true }),
    new Paragraph({ children: [new TextRun({ text: title, font: F, size: 16, smallCaps: true })], alignment: AlignmentType.CENTER, spacing: { after: 60 }, keepNext: true }),
    new Table({ width: { size: widths.reduce((a, b) => a + b, 0), type: WidthType.DXA }, columnWidths: widths,
      rows: [mk(header, true, false), ...rows.map((r, i) => mk(r, false, i === rows.length - 1))] }),
  ];
  if (note) out.push(new Paragraph({ children: runs(note, { size: 14 }), alignment: AlignmentType.JUSTIFIED, spacing: { before: 40, after: 160 } }));
  else out.push(new Paragraph({ children: [], spacing: { after: 120 } }));
  return out;
}

// ---------- front matter (one column) ----------
const front = [
  new Paragraph({ children: [new TextRun({ text: 'Do Latent World Models Help in Unstructured Traffic? A Careful Evaluation of a V-JEPA 2 Predictor on Structured and Unstructured Roads', font: F, size: 44 })],
    alignment: AlignmentType.CENTER, spacing: { before: 0, after: 240 } }),
  new Table({
    width: { size: 10440, type: WidthType.DXA }, columnWidths: [3480, 3480, 3480],
    rows: [new TableRow({ children: [
      ['Muhammad Umair Ashraf', '271047570'], ['Talha Khan', '271045552'], ['Muhammad Talha Zulfiqar', '271046276'],
    ].map(([n, r]) => new TableCell({
      width: { size: 3480, type: WidthType.DXA }, borders: { top: none, bottom: none, left: none, right: none },
      children: [
        new Paragraph({ children: [new TextRun({ text: n, font: F, size: 22 })], alignment: AlignmentType.CENTER }),
        new Paragraph({ children: [new TextRun({ text: `Roll No. ${r}`, font: F, size: 18, italics: true })], alignment: AlignmentType.CENTER }),
        new Paragraph({ children: [new TextRun({ text: 'Dept. of Computer Science', font: F, size: 18, italics: true })], alignment: AlignmentType.CENTER }),
        new Paragraph({ children: [new TextRun({ text: 'Forman Christian College', font: F, size: 18, italics: true })], alignment: AlignmentType.CENTER }),
        new Paragraph({ children: [new TextRun({ text: '(A Chartered University), Lahore, Pakistan', font: F, size: 18, italics: true })], alignment: AlignmentType.CENTER }),
      ],
    })) })],
  }),
  new Paragraph({ children: [], spacing: { after: 200 } }),
];

// ---------- body (two columns) ----------
const B = [];
const add = (...x) => x.forEach((e) => (Array.isArray(e) ? B.push(...e) : B.push(e)));

add(new Paragraph({ alignment: AlignmentType.JUSTIFIED, spacing: { after: 80 }, children: [
  new TextRun({ text: 'Abstract', font: F, size: 18, bold: true, italics: true }),
  new TextRun({ text: '—Self-supervised video encoders such as V-JEPA 2 are presented as the basis of world models that predict the future in a latent space. We ask whether a small latent predictor on top of a frozen V-JEPA 2 ViT-L encoder helps on unstructured South Asian traffic, compared with structured roads. We build a subset of IDD Temporal clips selected for pedestrians and two-wheelers (186 clips, 18 drives) and pair it with 19 KITTI windows (7 drives). With drive-level cross-validation, three seeds and drive-level bootstrap intervals, a 7.9 M-parameter transformer predictor lowers the latent prediction error by 30.7% relative to a constant baseline (33.6% on IDD, 22.5% on KITTI). However, a ridge regression from the last context frame matches it (difference +0.6%, 95% CI −0.4 to +1.5%). A data-scaling study shows that the predictor is data-limited: it trails ridge by 7.2% with 100 training clips and overtakes it on IDD (+1.7%) with about 400. Transfer is asymmetric: training on IDD and testing on KITTI raises the error by 14%, the reverse by 53%. For a left/straight/right motion probe, a constant-velocity box tracker (0.798 accuracy) beats every latent probe, and even the true future latent adds nothing to it. Latent predictors for unstructured traffic need more data and evaluation tasks that require anticipation.', font: F, size: 18, bold: true }),
] }));
add(new Paragraph({ alignment: AlignmentType.JUSTIFIED, spacing: { after: 160 }, children: [
  new TextRun({ text: 'Index Terms', font: F, size: 18, bold: true, italics: true }),
  new TextRun({ text: '—world models, self-supervised learning, V-JEPA 2, unstructured traffic, autonomous driving, evaluation, baselines.', font: F, size: 18, bold: true }),
] }));

add(H1('I', 'Introduction'));
add(P('Road scenes in South Asian cities are dense and loosely structured. Motorcycles, auto-rickshaws, buses and pedestrians share the same space, lane markings are often ignored, and agents change direction with little warning. A driving system that could anticipate such scenes would be valuable. One proposed route is a *world model* that predicts the future of a scene in an abstract representation space instead of in pixels [1]. Joint-embedding predictive architectures (JEPA) learn such representations by predicting the embeddings of hidden parts of an image or video [2], [3]. The latest of these, V-JEPA 2, is trained on more than one million hours of video and is described as a basis for understanding, prediction and planning [4].'));
add(P('This raises a practical question: does a light-weight latent predictor on top of a frozen V-JEPA 2 encoder actually help in unstructured traffic, and does it help more or less than on structured roads? We study it on two datasets that differ in traffic structure: clips from the IDD Temporal release [5], [6], selected for pedestrians and two-wheelers, and windows from KITTI [7]. We train only a small predictor (7.9 M parameters) to map the encoder tokens of eight context frames to the tokens of the next eight frames.'));
add(P('A central part of this work is the evaluation protocol. Small test sets, unfair baselines and labels that can be solved without the future can all make a predictor look better than it is. Simple baselines are known to be hard to beat in motion prediction [8]. We therefore split data by drive, use 9-fold cross-validation over all 25 drives with three seeds, report drive-level bootstrap intervals, and compare against constant, copy, linear and tracker baselines. Our contributions are:'));
add(BUL('A small benchmark of 186 IDD Temporal clips rich in pedestrians and two-wheelers (4.63 people and 2.20 motorcycles per frame), with a script that rebuilds it.'));
add(BUL('A fair protocol for latent prediction: drive-level cross-validation, drive-level confidence intervals, and constant, copy, ridge and tracker baselines.'));
add(BUL('Evidence that the predictor reduces the latent error by about 31% over a constant guess but only ties a linear map, and that it is data-limited: it gains on the linear map as the training set grows.'));
add(BUL('Evidence that transfer is asymmetric (unstructured-to-structured transfers well, the reverse does not) and that a common motion-direction probe can be solved from past box motion alone.'));

add(H1('II', 'Related Work'));
add(H2('A', 'Joint-Embedding Predictive Architectures'));
add(P('LeCun proposed predicting in representation space so that a model can ignore unpredictable detail [1]. I-JEPA applies this to images by predicting the embeddings of masked blocks [2]. V-JEPA extends it to video with a feature-prediction objective and no pixel reconstruction [3]. V-JEPA 2 scales pre-training and adds an action-conditioned predictor for robot planning [4]. These works evaluate frozen features with attentive probes on recognition benchmarks; we instead test a latent forecasting head on driving video and compare it with simple baselines.'));
add(H2('B', 'World Models for Driving'));
add(P('World models that learn the dynamics of an environment were popularised for control by Ha and Schmidhuber [9] and by the Dreamer family [10]. In driving, GAIA-1 generates future video from video, text and action inputs with a 6.5 B-parameter transformer [11]. Such models are large and trained on proprietary data. Our setting is deliberately small: a frozen public encoder, a 7.9 M-parameter predictor and a few hundred clips, as is realistic for a student or low-resource lab.'));
add(H2('C', 'Unstructured Traffic Data'));
add(P('IDD was introduced to study driving in unconstrained environments with many classes that are rare elsewhere, such as auto-rickshaws [5]. IDD-X adds ego-relative important-object tracks in dense, unstructured traffic [12]. KITTI [7] is the standard example of structured European roads. We use IDD Temporal [6] for the unstructured domain and KITTI raw drives for the structured domain.'));
add(H2('D', 'Simple Baselines and Probing'));
add(P('Learned trajectory predictors such as Social LSTM [13] model interactions in crowds, yet Schöller *et al.* showed that a constant-velocity model can match or beat many of them [8]. Linear probes are a standard way to test what information a representation contains [14]. We combine both ideas: we probe encoder and predictor features for the future motion of an agent, and we compare the probes with a constant-velocity tracker.'));

add(H1('III', 'Method'));
add(...figure('fig1_method.png', 'Fig. 1. Pipeline. Eight context frames are encoded by the frozen V-JEPA 2 ViT-L encoder. A 4-layer transformer predicts the tokens of the next four temporal slots, which are compared with the encoder tokens of the future frames from a 16-frame pass.'));
add(H2('A', 'Clips and Frozen Encoder'));
add(P('Each clip has 16 RGB frames at 7.5 fps (about 2.1 s), resized to 256×256. The encoder is the public V-JEPA 2 ViT-L checkpoint (facebook/vjepa2-vitl-fpc64-256, 326 M parameters, all frozen) [4], [15]. It uses 16×16 patches and tubelets of two frames, so 16 frames give eight temporal slots of 16×16 tokens of dimension 1024. We average-pool each slot to 8×8 tokens. The context is the first eight frames encoded alone (four slots, 256 tokens). The targets are the last four slots of a 16-frame pass (256 tokens). Context and target tokens are normalised with a per-token LayerNorm without affine parameters, as V-JEPA does for its targets.'));
add(H2('B', 'Latent Predictor'));
add(P('The predictor projects context tokens from 1024 to 384 dimensions, adds learned temporal-slot and spatial-cell embeddings, appends one learned mask token per future position, and processes the sequence with four pre-norm transformer layers (6 heads, MLP ratio 4, dropout 0.1). The outputs at the future positions are projected back to 1024 dimensions. The model has 7,914,496 parameters. It is trained with a Smooth-L1 loss (β = 1), AdamW (learning rate 3×10⁻⁴, weight decay 0.05), batch size 16, three warm-up epochs and a cosine schedule, gradient clipping at 1.0, up to 100 epochs and early stopping after 20 epochs without validation improvement. On a T4 GPU the predictor takes 3.4–3.7 ms per clip and the encoder 75–92 ms (measured in three runs).'));
add(H2('C', 'Baselines'));
add(P('*Train-mean* predicts the mean target of the training clips. *Copy-last* repeats the last context slot for every future slot, taken either from the 8-frame context pass (cross-pass, as in our first version) or from the 16-frame pass (same pass). *Frozen-future clip* encodes a clip in which the last context frame is repeated eight times. *Ridge* is a linear map from each token of the last context slot to the token at the same position in each future slot, fitted in closed form on the training clips [16], with the penalty chosen on the validation clips from 10¹ to 10⁵. As a diagnostic we also measure the difference between the same frames encoded in the 8-frame and the 16-frame pass.'));
add(H2('D', 'Metric'));
add(P('The latent mean squared error (L-MSE) is the squared error between predicted and target tokens in LayerNorm space, averaged over tokens, channels and the four future slots; lower is better. We also record cosine similarity; it also ranks the predictor first.'));
add(H2('E', 'Motion Probes and Tracker Baseline'));
add(P('Pseudo-labels come from YOLOv8n [17] trained on COCO [18] (confidence 0.30, person, bicycle, car, motorcycle, bus, truck) and ByteTrack [19]. The focal agent of a clip is the largest tracked agent (normalised area ≥ 0.004) visible in both the last context frame and the last frame. Its horizontal box-centre shift *dx* between these frames gives the label: left (*dx* < −0.04), right (*dx* > 0.04) or straight. A linear probe with balanced class weights predicts the label from features pooled over the agent box: the last context slot (*ctx_last*), optionally with the change from it to the mean predicted future (*+predicted*) or to the true future tokens (*+oracle*). The latent part is reduced to 64 dimensions with PCA fitted on the training clips. We test the original pooling over the box cells and a version with the box grown by one cell. The constant-velocity tracker extrapolates the mean box-centre velocity of the last five context frames over eight frames and applies the same thresholds; it needs no training.'));
add(H2('F', 'Evaluation Protocol'));
add(P('Clips from one drive never appear in two splits. Our main experiment is 9-fold group cross-validation over all 25 drives (each drive is tested once), with one KITTI and three IDD training drives held out for early stopping, repeated with three seeds (27 runs). Means and 95% intervals are computed with a bootstrap over drives (5,000 resamples), so each drive has equal weight [20]. Differences between methods are paired on the same clips. We also report the official split (5 test drives), a transfer experiment and a data-scaling experiment.'));

add(H1('IV', 'Data'));
add(...figure('fig2_examples.png', 'Fig. 2. Example clips. Top two rows: IDD Temporal clips from our subset with auto-rickshaws, motorcycles, pedestrians and a bus. Bottom row: a KITTI window. Columns show the first frame, the last context frame and the last future frame.'));
add(P('**Structured (KITTI).** We use 19 windows of 100 frames from 7 KITTI raw drives (left colour camera), resampled from 10 to 7.5 fps by nearest-frame selection; the measured mean rate is 7.25 fps because of irregular source timestamps.', { noIndent: true }));
add(P('**Unstructured (IDD Temporal).** Our copy contains 819 clip folders with at least 31 frames; 660 pass a frame-order check. We keep every second frame of 31 to obtain 16 frames (we assume a 15 fps source, which we could not verify), crop the centre to 16:9 and resize to at most 960 px wide. Each clip is scored by running YOLOv8n on four frames and counting people, motorcycles and bicycles per frame. We keep clips with at least 3 such agents per frame, at most 16 clips per drive, no overlapping frame ranges and no visible cuts. This gives 186 clips (2,976 frames) from 18 drives with 4.63 people and 2.20 motorcycles per frame, about twice the 2.30 and 1.08 of our earlier subset selected without this criterion. COCO has no auto-rickshaw class, so rickshaws are not counted; in a visual check of 16 random clips they were visible in about 10. Bicycles are almost absent (0.01 per frame).'));
add(P('**Clips and splits.** Windows of 16 frames with a hop of 4 give 604 clips from 205 sequences and 25 drives; 504 clips have a focal agent and a label. On the official split there are 418 training, 101 validation and 85 test clips. For the data-scaling study we built a larger subset with the same rules but a lower threshold (1.5 agents per frame) and a cap of 30 clips per drive: 320 IDD clips from 20 drives, 738 clips in total.'));

add(H1('V', 'Results'));
add(H2('A', 'Latent Prediction Error'));
add(...table('Latent prediction error (L-MSE, lower is better; best in bold). 9-fold drive-level cross-validation, 3 seeds, mean over drives.', 'I',
  ['Method', 'All (25)', 'KITTI (7)', 'IDD (18)'],
  [
    ['Latent predictor', '**0.2988**', '0.3080', '**0.2952**'],
    ['Ridge (last context slot)', '0.3007', '**0.3066**', '0.2984'],
    ['Train-mean', '0.4313', '0.3975', '0.4444'],
    ['Copy-last (cross-pass)', '0.4911', '0.5046', '0.4858'],
    ['Copy-last (same pass)', '0.5576', '0.5648', '0.5548'],
    ['Frozen-future clip', '0.6772', '0.6778', '0.6770'],
    ['Diag.: 8- vs 16-frame pass', '0.4044', '0.4038', '0.4046'],
  ], [2240, 940, 930, 930],
  'Predictor vs. train-mean: −30.7% [28.2, 33.0] (all), −22.5% (KITTI), −33.6% (IDD). Predictor vs. ridge: +0.6% [−0.4, +1.5] (all), −0.5% [−3.1, +2.0] (KITTI), +1.1% [+0.4, +1.8] (IDD); positive means the predictor is better.'));
add(P('Table I shows the main result. The predictor lowers the error by 30.7% [28.2, 33.0] relative to the train-mean, more on IDD (33.6%) than on KITTI (22.5%). All "nothing moves" baselines are worse than the constant train-mean, so copy-last is a weak reference in this space; the 8- versus 16-frame pass offset alone costs 0.404, more than the predictor\'s total error. Against ridge the picture changes: the difference is +0.6% with an interval that includes zero. Only on IDD is the predictor significantly better, by 1.1% [0.4, 1.8]. The predictor\'s test error varies little between seeds (0.331, 0.333 and 0.328 on the official split).'));
add(P('On the official split (5 test drives) the result is the same: predictor 0.3086, ridge 0.3057, train-mean 0.4744 (predictor vs. ridge −0.9% [−4.9, +2.1]). Training and evaluating with future-only targets, in which the future frames are encoded without the context, gives predictor 0.2939 and ridge 0.2906, so the choice of target does not inflate the result.'));

add(H2('B', 'Transfer Between Road Types'));
add(...table('Transfer between domains (L-MSE on the test domain, 3 seeds).', 'II',
  ['Train → test', 'Predictor', 'Ridge', 'Train-mean', 'Both (E3)'],
  [
    ['KITTI → IDD (18 drives)', '0.4504', '0.3973', '0.4959', '0.2952'],
    ['IDD → KITTI (7 drives)', '0.3504', '0.3375', '0.5023', '0.3080'],
  ], [1640, 860, 820, 900, 820],
  '"Both (E3)": the same test drives in cross-validation with training data from both domains.'));
add(P('Table II trains on one domain and tests on the other. A model trained only on KITTI and tested on IDD has 53% higher error than the cross-validated model and is only 9.2% [8.0, 10.3] better than the train-mean. A model trained only on IDD and tested on KITTI has 14% higher error and stays 30.2% [29.2, 31.2] better than the train-mean, although the IDD training set is smaller. Dynamics learned on unstructured roads appear to cover structured roads, but not the reverse. Ridge transfers better than the predictor in both directions (by 13.4% and 3.8%). The "both" column is trained on both domains, not on the target domain alone.'));

add(H2('C', 'Data Scaling'));
add(...figure('fig3_scaling.png', 'Fig. 3. Test L-MSE versus number of training clips (larger subset, 3-fold drive-level cross-validation, 2 seeds, 95% intervals over drives). The predictor gains on ridge as data grows and is 1.7% better on IDD with about 400 clips. The train-mean (about 0.415) is not shown.'));
add(P('Because the predictor ties a linear map, we asked whether it is limited by data. On the larger subset we trained on 25%, 50% and 100% of the training clips (nested) with fixed validation and test drives. Fig. 3 shows the result. With 100 clips ridge is 7.2% [6.2, 8.4] better than the predictor; with 200 clips 2.1%. With about 400 clips the predictor is 1.0% better overall ([−0.1, +1.9]) and 1.7% [1.1, 2.3] better on IDD. Over this range the predictor\'s error falls by 12% (0.337 to 0.297) and ridge\'s by only 5% (0.314 to 0.300). The tie in Table I therefore reflects a small training set, not a ceiling of the predictor. We tested only three sizes and two seeds, so we cannot say how far the trend continues.'));

add(H2('D', 'Motion Probes and the Tracker'));
add(...figure('fig4_probes.png', 'Fig. 4. Accuracy of motion-direction probes in cross-validation (504 labelled clips, 24 drives, 3 seeds; lines are 95% intervals over drives). A constant-velocity tracker beats every latent probe; adding the true future latent to the tracker does not help.'));
add(P('Fig. 4 shows that the constant-velocity tracker reaches 0.798 [0.764, 0.840] accuracy without any learning, 0.147 [0.063, 0.240] above the *ctx_last* probe. Adding the predicted future to *ctx_last* changes the accuracy by −0.002 [−0.053, +0.044]; adding the true future changes it by +0.009. On IDD alone the true future adds 0.052 [0.020, 0.085] but the predicted future adds only 0.006, so the useful information exists in the future latent but the predictor does not recover it. The original pooling is better than the grown box (0.741 vs. 0.650). On the official split the probes looked much stronger (*ctx_last* 0.857 on 35 KITTI clips), which shows how misleading a small test set can be.'));
add(P('To test the limit directly, we gave the probe the tracker\'s decision as three one-hot features. Alone, this probe reproduces the tracker exactly (0.788 on KITTI, 0.816 on IDD). Adding the true future latent with the original pooling gives 0.805, a change of +0.007 [−0.020, +0.036]; adding encoder features with the grown box even lowers the accuracy on IDD, a sign of over-fitting with about 400 training clips. On the 102 clips where the tracker is wrong, latent probes still beat the majority class (0.48 to 0.58 vs. 0.38), and adding the predicted future gives +0.049 [−0.031, +0.128], a hint that does not reach significance. In short, the left/straight/right label is almost fully explained by past box motion, so it cannot show the value of future prediction.'));

add(H2('E', 'Further Checks'));
add(P('*Ego-motion.* On KITTI we added the car\'s own speed, yaw rate and acceleration from the OXTS sensor. Alone they reach 0.406 accuracy (majority 0.477), even when they include the future, and they do not improve *ctx_last* (−0.031). The labels are not explained by the ego-vehicle\'s turning. *Scene complexity.* Splitting clips into terciles of a complexity score (number of agents and heading entropy) inside each domain, the predictor\'s error stays near 0.30 in every tercile, and it ties ridge in all of them except IDD mid, where it is 1.1% [0.1, 2.1] better. On IDD the gain over the train-mean grows from 30.5% to 36.3% from low to high complexity, but only because the constant baseline gets worse in busy scenes.'));

add(H1('VI', 'Discussion and Limitations'));
add(P('Our results give a mixed but useful picture. A small predictor on frozen V-JEPA 2 features does capture scene dynamics, most clearly on unstructured roads, and it is the only method whose advantage grows with data. However, at the scale a small lab can afford, a linear map is just as good, and a motion label that many studies use can be solved without the future. We see two lessons. First, latent predictors should always be compared with ridge and tracker baselines, with intervals over drives rather than clips. Second, evaluation tasks for world models in traffic should require anticipation, for example sudden turns, stops or crossings that past motion cannot predict.'));
add(P('The study has clear limits. Labels are pseudo-labels from a COCO detector that has no auto-rickshaw class. KITTI and IDD differ in country, camera, crop and frame rate, not only in traffic structure; the complexity slices reduce but do not remove this confound. We have 25 drives (7 structured), one encoder, 8×8 pooled tokens and a 1.07 s horizon. The IDD frame rate is assumed, not verified. The data-scaling study has three sizes, two seeds and at most about 400 training clips.'));

add(H1('VII', 'Conclusion'));
add(P('We evaluated a 7.9 M-parameter latent predictor on a frozen V-JEPA 2 encoder for structured and unstructured traffic with a strict, drive-level protocol. The predictor reduces the latent error by about 31% over a constant guess, more on IDD than on KITTI, but only ties a linear map at our data scale; it overtakes the linear map on IDD as the training set grows to about 400 clips. Models trained on unstructured roads transfer to structured roads far better than the reverse. A simple tracker beats all latent probes for motion direction, and even a perfect future latent does not improve on it. Future work should use more unstructured driving data, detectors that recognise auto-rickshaws, and evaluation tasks that need anticipation.'));

// ---------- references ----------
add(new Paragraph({ children: [new TextRun({ text: 'References', font: F, size: 20, smallCaps: true })], alignment: AlignmentType.CENTER, spacing: { before: 200, after: 100 }, keepNext: true }));
const REFS = [
  'Y. LeCun, "A path towards autonomous machine intelligence," OpenReview preprint, version 0.9.2, Jun. 2022.',
  'M. Assran, Q. Duval, I. Misra, P. Bojanowski, P. Vincent, M. Rabbat, Y. LeCun, and N. Ballas, "Self-supervised learning from images with a joint-embedding predictive architecture," in *Proc. IEEE/CVF Conf. Comput. Vis. Pattern Recognit. (CVPR)*, 2023, pp. 15619–15629.',
  'A. Bardes, Q. Garrido, J. Ponce, X. Chen, M. Rabbat, Y. LeCun, M. Assran, and N. Ballas, "Revisiting feature prediction for learning visual representations from video," arXiv:2404.08471, 2024.',
  'M. Assran *et al.*, "V-JEPA 2: Self-supervised video models enable understanding, prediction and planning," arXiv:2506.09985, 2025.',
  'G. Varma, A. Subramanian, A. Namboodiri, M. Chandraker, and C. V. Jawahar, "IDD: A dataset for exploring problems of autonomous navigation in unconstrained environments," in *Proc. IEEE Winter Conf. Appl. Comput. Vis. (WACV)*, 2019, pp. 1743–1751.',
  'IDD Temporal dataset, INSAAN dataset portal, IIIT Hyderabad. [Online]. Available: https://insaan.iiit.ac.in/',
  'A. Geiger, P. Lenz, C. Stiller, and R. Urtasun, "Vision meets robotics: The KITTI dataset," *Int. J. Robot. Res.*, vol. 32, no. 11, pp. 1231–1237, 2013.',
  'C. Schöller, V. Aravantinos, F. Lay, and A. Knoll, "What the constant velocity model can teach us about pedestrian motion prediction," *IEEE Robot. Autom. Lett.*, vol. 5, no. 2, 2020, doi: 10.1109/LRA.2020.2969925.',
  'D. Ha and J. Schmidhuber, "World models," arXiv:1803.10122, 2018.',
  'D. Hafner, J. Pasukonis, J. Ba, and T. Lillicrap, "Mastering diverse domains through world models," arXiv:2301.04104, 2023.',
  'A. Hu *et al.*, "GAIA-1: A generative world model for autonomous driving," arXiv:2309.17080, 2023.',
  'C. Parikh, R. Saluja, C. V. Jawahar, and R. K. Sarvadevabhatla, "IDD-X: A multi-view dataset for ego-relative important object localization and explanation in dense and unstructured traffic," in *Proc. IEEE Int. Conf. Robot. Autom. (ICRA)*, 2024; arXiv:2404.08561.',
  'A. Alahi, K. Goel, V. Ramanathan, A. Robicquet, L. Fei-Fei, and S. Savarese, "Social LSTM: Human trajectory prediction in crowded spaces," in *Proc. IEEE Conf. Comput. Vis. Pattern Recognit. (CVPR)*, 2016, pp. 961–971.',
  'G. Alain and Y. Bengio, "Understanding intermediate layers using linear classifier probes," arXiv:1610.01644, 2016.',
  'A. Dosovitskiy *et al.*, "An image is worth 16x16 words: Transformers for image recognition at scale," in *Proc. Int. Conf. Learn. Represent. (ICLR)*, 2021.',
  'A. E. Hoerl and R. W. Kennard, "Ridge regression: Biased estimation for nonorthogonal problems," *Technometrics*, vol. 12, no. 1, pp. 55–67, 1970.',
  'G. Jocher, A. Chaurasia, and J. Qiu, "Ultralytics YOLOv8," software, 2023. [Online]. Available: https://github.com/ultralytics/ultralytics',
  'T.-Y. Lin *et al.*, "Microsoft COCO: Common objects in context," in *Proc. Eur. Conf. Comput. Vis. (ECCV)*, 2014, pp. 740–755.',
  'Y. Zhang *et al.*, "ByteTrack: Multi-object tracking by associating every detection box," in *Proc. Eur. Conf. Comput. Vis. (ECCV)*, 2022.',
  'B. Efron and R. J. Tibshirani, *An Introduction to the Bootstrap*. New York, NY, USA: Chapman & Hall, 1993.',
];
REFS.forEach((r, i) => add(new Paragraph({
  children: [new TextRun({ text: `[${i + 1}]\t`, font: F, size: 16 }), ...runs(r, { size: 16 })],
  alignment: AlignmentType.JUSTIFIED, indent: { left: 360, hanging: 360 }, tabStops: [{ type: 'left', position: 360 }], spacing: { after: 30 },
})));

// ---------- document ----------
const page = { size: { width: 12240, height: 15840 }, margin: { top: 1080, bottom: 1440, left: 900, right: 900 } };
const doc = new Document({
  creator: 'Muhammad Umair Ashraf, Talha Khan, Muhammad Talha Zulfiqar',
  title: 'Do Latent World Models Help in Unstructured Traffic?',
  styles: { default: { document: { run: { font: F, size: 20 } } } },
  numbering: { config: [{ reference: 'contrib', levels: [{ level: 0, format: LevelFormat.BULLET, text: '•', alignment: AlignmentType.LEFT,
    style: { paragraph: { indent: { left: 360, hanging: 200 } } } }] }] },
  sections: [
    { properties: { page }, children: front },
    { properties: { page, type: SectionType.CONTINUOUS, column: { count: 2, space: 360 } }, children: B },
  ],
});
Packer.toBuffer(doc).then((buf) => { fs.writeFileSync(OUT, buf); console.log('written', OUT, buf.length, 'bytes'); });
