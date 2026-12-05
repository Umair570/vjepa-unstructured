// ---------- body (two columns): clean 2-page report. Numbers verified against the Colab outputs (v2 run 3, v3 run 1). ----------
const B = [];
const add = (...x) => x.forEach((e) => (Array.isArray(e) ? B.push(...e) : B.push(e)));
// block paragraphs with a gap instead of first-line indents: easier to read
const T = (text) => P(text, { noIndent: true, para: { spacing: { after: 90, line: 240 } } });
const LI = (ref, text) => new Paragraph({
  children: runs(text, { size: 20 }), alignment: AlignmentType.LEFT,
  numbering: { reference: ref, level: 0 }, spacing: { after: 50, line: 240 },
});
const NUM = (t) => LI('find', t);
const DOT = (t) => LI('contrib', t);
const LEAD = (t) => new Paragraph({ children: runs(t, { size: 20 }), spacing: { before: 40, after: 50 }, keepNext: true });

add(H1('I', 'Summary'));
add(T('World models try to predict what happens next in a scene. V-JEPA 2 is a video encoder built for this: it predicts the future as features (in a latent space), not as pixels [1], [2]. We asked a simple question: does a small predictor on top of the frozen V-JEPA 2 encoder help on busy South Asian roads, full of motorcycles, auto-rickshaws and pedestrians, and how does it compare with structured roads?'));
add(T('We built a set of busy IDD Temporal clips [3], added KITTI clips [4], and tested the predictor fairly against simple baselines. Our main contribution is described in Section III-F.'));
add(LEAD('**Main findings**'));
add(NUM('The predictor works: its error is 31% lower than a constant guess, with a larger gain on IDD than on KITTI.'));
add(NUM('A simple linear model (ridge regression) is just as good with our amount of data.'));
add(NUM('The predictor needs more data: as the training set grows, it overtakes the linear model on IDD.'));
add(NUM('Learning on busy roads transfers to structured roads, but not the other way round.'));
add(NUM('To tell whether an agent moves left, straight or right, a simple box tracker beats all latent features.'));

add(H1('II', 'Methodology'));
add(...figure('fig1_method.png', 'Fig. 1. Pipeline: frozen V-JEPA 2 encoder and a small predictor of future features.'));
add(H2('A', 'Data'));
add(DOT('**Busy roads (IDD):** we scored all 819 IDD Temporal clips with the YOLOv8n detector [5] and kept the busiest: 186 clips from 18 drives, with about 4.6 people and 2.2 motorcycles per frame. Rickshaws were visible in about 10 of 16 clips checked by eye.'));
add(DOT('**Structured roads (KITTI):** 19 windows from 7 drives.'));
add(DOT('Each clip has 16 frames at 7.5 fps (about 2 s): 8 past and 8 future frames. In total, 604 clips from 25 drives.'));
add(...figure('fig2_examples.png', 'Fig. 2. Example clips: two busy IDD clips and one KITTI clip.'));
add(H2('B', 'Model'));
add(DOT('**Encoder:** frozen V-JEPA 2 ViT-L (326 M parameters), not trained.'));
add(DOT('**Predictor:** a small 4-layer transformer (7.9 M parameters) that reads the past features and predicts the future features. It is the only part we train.'));
add(DOT('**Error measure:** latent mean squared error (L-MSE); lower is better.'));
add(H2('C', 'Baselines'));
add(DOT('**Constant:** always predicts the average future.'));
add(DOT('**Ridge regression [6]:** a linear map from the last past frame to the future.'));
add(DOT('**Constant-velocity tracker [7]:** keeps moving the agent\'s box at its past speed (used for the motion test).'));
add(H2('D', 'How we tested'));
add(DOT('Training and test drives never mix. Main test: 9-fold cross-validation over all 25 drives, 3 seeds, 95% intervals from a bootstrap over drives [8].'));
add(DOT('Extra tests: transfer between road types; more data (320 IDD clips); and a left / straight / right motion test (labels from YOLOv8n + ByteTrack [9]).'));

add(H1('III', 'Results and Discussion'));
add(...table('Main results (cross-validation, 25 drives, 3 seeds)', 'I',
  ['L-MSE (lower is better)', 'All', 'KITTI', 'IDD'],
  [
    ['Latent predictor', '**0.299**', '0.308', '**0.295**'],
    ['Ridge (linear)', '0.301', '**0.307**', '0.298'],
    ['Constant (average future)', '0.431', '0.398', '0.444'],
    ['Predictor vs constant', '−31%', '−23%', '−34%'],
    ['Predictor vs ridge', '+0.6%', '−0.5%', '+1.1%'],
  ], [2240, 940, 930, 930],
  'Best in bold. Positive "vs ridge" means the predictor is better; only the IDD gain is significant.'));
add(H2('A', 'The predictor works, but a linear model ties it'));
add(T('The predictor cuts the error by 31% compared with a constant guess, and by more on IDD (34%) than on KITTI (23%) (Table I). But ridge regression is almost as good: overall, the difference (+0.6%) is within the noise. Only on IDD is the predictor better, by a small 1.1%. This held for all three seeds and on the official split.'));
add(H2('B', 'More data helps the predictor more'));
add(...figure('fig3_scaling.png', 'Fig. 3. Test error vs number of training clips (95% intervals over drives).'));
add(T('With 100 training clips ridge is 7% better. With about 400 clips the predictor wins, by 1.7% on IDD (Fig. 3). The predictor improves much faster as data grows, so the tie comes from our small dataset, not from a limit of the model.'));
add(H2('C', 'Transfer works one way'));
add(T('A model trained only on KITTI makes 53% more error on IDD. A model trained only on IDD makes just 14% more error on KITTI. Busy roads seem to teach what structured roads need, but not the reverse.'));
add(H2('D', 'The motion test is too easy'));
add(T('A tracker that simply continues the past motion is right 80% of the time, better than the best probe on latent features (74%) (Fig. 4). Even the true future features add nothing to the tracker (+0.7 points, not significant). So this common test is solved by past motion alone and cannot show the value of a world model.'));
add(...figure('fig4_probes.png', 'Fig. 4. Accuracy for left / straight / right (504 clips, 24 drives, 3 seeds; 95% intervals). The tracker beats every latent probe.'));
add(H2('E', 'Limitations'));
add(T('The labels come from a detector without a rickshaw class; KITTI and IDD also differ in country and camera; we have only 25 drives and one encoder.'));

add(H2('F', 'Our main contribution'));
add(T('Our main contribution is a **careful, fair evaluation**, not a new model:'));
add(LI('mc', '**A benchmark of busy South Asian traffic:** 186 IDD clips chosen for people and two-wheelers, with a script that rebuilds it.'));
add(LI('mc', '**A fair way to test:** training and test drives never mix, cross-validation over all drives with three seeds, and strong simple baselines (ridge regression and a tracker).'));
add(LI('mc', '**What it showed:** the real gain is much smaller than it first looks, it grows with more data, and a common motion test cannot measure future prediction.'));
add(T('**Why it matters:** with a weak baseline and the small official test set, we would have reported a 39% gain (over copy-last) and 86% probe accuracy on KITTI. The fair test gives 0.6% over ridge and 67–75%. World-model results are easy to inflate: they need fair baselines, testing by drive, more busy-road data, and tests that need anticipation, such as sudden turns or stops.'));

// ---------- references ----------
add(new Paragraph({ children: [new TextRun({ text: 'References', font: F, size: 20, smallCaps: true })], alignment: AlignmentType.CENTER, spacing: { before: 160, after: 60 }, keepNext: true }));
const REFS = [
  'Y. LeCun, "A path towards autonomous machine intelligence," OpenReview preprint, 2022.',
  'M. Assran *et al.*, "V-JEPA 2: Self-supervised video models enable understanding, prediction and planning," arXiv:2506.09985, 2025.',
  'G. Varma *et al.*, "IDD: A dataset for exploring problems of autonomous navigation in unconstrained environments," in *Proc. IEEE WACV*, 2019, pp. 1743–1751.',
  'A. Geiger, P. Lenz, C. Stiller, and R. Urtasun, "Vision meets robotics: The KITTI dataset," *Int. J. Robot. Res.*, vol. 32, no. 11, pp. 1231–1237, 2013.',
  'G. Jocher, A. Chaurasia, and J. Qiu, "Ultralytics YOLOv8," software, 2023.',
  'A. E. Hoerl and R. W. Kennard, "Ridge regression: Biased estimation for nonorthogonal problems," *Technometrics*, vol. 12, no. 1, pp. 55–67, 1970.',
  'C. Schöller, V. Aravantinos, F. Lay, and A. Knoll, "What the constant velocity model can teach us about pedestrian motion prediction," *IEEE Robot. Autom. Lett.*, vol. 5, no. 2, 2020.',
  'B. Efron and R. J. Tibshirani, *An Introduction to the Bootstrap*. Chapman & Hall, 1993.',
  'Y. Zhang *et al.*, "ByteTrack: Multi-object tracking by associating every detection box," in *Proc. ECCV*, 2022.',
];
REFS.forEach((r, i) => add(new Paragraph({
  children: [new TextRun({ text: `[${i + 1}]\t`, font: F, size: 15 }), ...runs(r, { size: 15 })],
  alignment: AlignmentType.JUSTIFIED, indent: { left: 360, hanging: 360 }, tabStops: [{ type: 'left', position: 360 }], spacing: { after: 20 },
})));
