# E8 - hard cases: does the future latent help where the simple tracker is wrong?   (run the E3 and E5 cells first)
assert all(k in globals() for k in ('P3', 'lab', 'cv_split')), 'run the E3 and E5 cells first'
trk_ok = (lab.cv_pred == lab.y_cls)
print('tracker wrong / labelled clips per domain:', {dom: f'{int((~g).sum())}/{len(g)}' for dom, g in trk_ok.groupby(lab.domain)})

# E8a: E3 probes (all seeds), split into clips where the tracker is right / wrong. diff = paired difference to ctx_last on the same clips.
t8 = pd.concat([probe_table(P3[P3.clip_id.isin(ids)]).assign(subset=name)
                for name, ids in (('tracker_right', lab.index[trk_ok]), ('tracker_wrong', lab.index[~trk_ok]))], ignore_index=True)
t8.to_csv(EXP / 'summary_E8a_hard_cases.csv', index=False)
print('\n===== E8a: E3 probes on clips where the tracker is right / wrong =====')
print(t8[['subset', 'domain', 'source', 'n_clips', 'n_drives', 'acc', 'ci_lo', 'ci_hi', 'test_majority', 'diff_vs_ref', 'diff_lo', 'diff_hi']].round(3).to_string(index=False))

# E8b (fixed) - does ANY latent information add to the tracker?   (run the E3 and E5 cells first)
# The tracker's decision (left / straight / right) is given to the probe as 3 one-hot features ('trk'). A linear probe on the raw
# tracker shift could not learn the sharp thresholds with the standard probe settings (0.54 vs 0.80 for the rule), so the first E8b was not valid.
# 'oracle' = TRUE future latent (upper bound for any predictor). Frozen-encoder features only, 9 drive-level CV folds x 3 seeds, no predictor training.
assert all(k in globals() for k in ('lab', 'cv_split', 'outs')), 'run the E3 and E5 cells first'
EXTRA_FEATS['trk'] = np.zeros((len(df), 3), np.float32); EXTRA_FEATS['trk'][lab.index.values, lab.cv_pred.values.astype(int)] = 1
SRC8 = ['trk', 'trk&ctx_last', 'trk&ctx_last+oracle', 'trk&ctx_last+dynoracle', 'trk&ctx_last@d0', 'trk&ctx_last+oracle@d0', 'ctx_last@d0']
f8 = EXP / 'probe_E8b_v2.pkl'
if f8.exists(): P8 = pickle.load(open(f8, 'rb'))
else:
    keep_seed, rows = cfg.seed, []
    try:
        for seed in (0, 1, 2):
            for k in range(N_FOLDS):
                cfg.seed = seed; r = probe_clip_results(outs, cv_split(df, k, seed), sources=SRC8)
                if r is not None: rows.append(r.assign(seed=seed, fold=k))
    finally: cfg.seed = keep_seed
    P8 = pd.concat(rows, ignore_index=True); atomic_pickle(P8, f8)
rule = lab.loc[P8[P8.source == 'trk'].clip_id.unique()]
print('check: tracker RULE accuracy on these clips:', {dom: round(float((g.cv_pred == g.y_cls).mean()), 3) for dom, g in rule.groupby('domain')})
t8b = probe_table(P8, ref='trk'); t8b.to_csv(EXP / 'summary_E8b_tracker_plus_latent.csv', index=False)
print('check: probe on trk alone (should be close to the rule):', t8b[t8b.source == 'trk'].set_index('domain').acc.round(3).to_dict())
print('\n===== E8b: tracker decision + latent features (9 CV folds x 3 seeds, drive-level CIs, diff = paired difference to trk alone) =====')
print(t8b[['domain', 'source', 'n_clips', 'n_drives', 'acc', 'ci_lo', 'ci_hi', 'diff_vs_ref', 'diff_lo', 'diff_hi']].round(3).to_string(index=False))
print('\nRead: if trk&ctx_last+oracle is not above trk, even a PERFECT future latent adds nothing to the tracker for this label.')
