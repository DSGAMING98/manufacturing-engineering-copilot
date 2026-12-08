"""Reproduce the retrospective SECOM study and export exact row-level evidence.
Run from repository root: python -m real_models.reproduce_secom_paper
No production model or historical evidence file is overwritten.
"""
from pathlib import Path
import csv, json, hashlib, platform
import importlib.metadata as im
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.metrics import roc_auc_score, average_precision_score, f1_score
from sklearn.ensemble import ExtraTreesClassifier
from sklearn.impute import SimpleImputer
from sklearn.feature_selection import VarianceThreshold
from sklearn.pipeline import make_pipeline
from sklearn.linear_model import LogisticRegression
from real_models.train_real_models import fetch
from real_models.evaluate_secom_chrono import read_labels_and_timestamps
from real_models.temporal_robustness_review import fit_select, moving_block_interval
from real_models.final_review_temporal_models import choose
from real_models.chronological_baselines import candidate_sets, bootstrap_ci
from real_models.fair_cv_review import candidates
from real_models.secom_block_diagnostics import fixed_budget, best_test_oracle, missingness_audit
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/"research_artifacts/secom_reproduction"
EXPECTED="eea568baf3c2229096d7d294cf0b096b5502bd96d92c0b80a65b84714059be8e"

def main():
    OUT.mkdir(parents=True,exist_ok=True)
    folder,sha=fetch("secom")
    if sha!=EXPECTED: raise RuntimeError("Dataset archive differs from original: "+sha)
    x=np.genfromtxt(folder/"secom.data",missing_values="NaN")
    y,ts=read_labels_and_timestamps(folder/"secom_labels.data")
    assert x.shape==(1567,590) and y.sum()==104
    order=np.argsort(ts,kind="stable"); rank=np.empty(len(y),dtype=int);rank[order]=np.arange(len(y))
    a,b=int(.6*len(y)),int(.8*len(y))
    chrono=(order[:a],order[a:b],order[b:])
    summary={"dataset_archive_sha256":sha,"python":platform.python_version(),"packages":{k:im.version(k) for k in ("numpy","scipy","scikit-learn","joblib","matplotlib")},"index_convention":"zero-based original source row index; chronological rank also zero-based","retrospective":True,"models":{},"random_period_diagnostics":[],"reconciliation":[]}
    def random_split(seed):
        dev,te=train_test_split(np.arange(len(y)),test_size=.2,stratify=y,random_state=seed)
        tr,va=train_test_split(dev,test_size=.25,stratify=y[dev],random_state=seed)
        return tr,va,te
    with (OUT/"split_indices.csv").open("w",newline="") as sf,(OUT/"predictions.csv").open("w",newline="") as pf:
        splits=csv.writer(sf);preds=csv.writer(pf)
        splits.writerow(["experiment","partition","source_row","chronological_rank","timestamp","label"])
        preds.writerow(["experiment","partition","source_row","chronological_rank","label","score","threshold"])
        def record(name,parts,model,setting,threshold,validation_auc,features=None):
            tr,va,te=parts
            for p,ids in zip(("train","validation","test"),parts):
                assert len(set(ids))==len(ids)
                for i in ids:splits.writerow([name,p,int(i),int(rank[i]),ts[i].isoformat(),int(y[i])])
            assert len(set(tr)&set(va))==0 and len(set(tr)&set(te))==0 and len(set(va)&set(te))==0
            z=x if features is None else x[:,features]
            for p,ids in (("validation",va),("test",te)):
                scores=model.predict_proba(z[ids])[:,1]
                for i,s in zip(ids,scores):preds.writerow([name,p,int(i),int(rank[i]),int(y[i]),repr(float(s)),repr(float(threshold))])
            yp=y[te]; predicted=scores>=threshold
            result={"auc":float(roc_auc_score(yp,scores)),"ap":float(average_precision_score(yp,scores)),"f1":float(f1_score(yp,predicted,zero_division=0)),"alerts":int(predicted.sum()),"caught":int((predicted&(yp==1)).sum()),"setting":setting,"threshold":float(threshold),"validation_auc":float(validation_auc)}
            summary["models"][name]=result
            return scores,result
        def extra(name,parts,seed=42,features=None):
            tr,va,_=parts;z=x if features is None else x[:,features]
            if seed==42:
                auc,mf,model,th=fit_select(z[tr],y[tr],z[va],y[va]);setting=str(mf)
            else:
                opts=[(str(f),make_pipeline(SimpleImputer(strategy="median"),ExtraTreesClassifier(n_estimators=600,max_features=f,class_weight="balanced",random_state=seed,n_jobs=-1))) for f in ("sqrt",.3,.5)]
                model,setting,auc,th=choose(y[va],opts,z[tr],y[tr],z[va])
            return record(name,parts,model,setting,th,auc,features)
        def family(name,parts,opts):
            tr,va,_=parts
            model,setting,auc,th=choose(y[va],opts,x[tr],y[tr],x[va])
            return record(name,parts,model,setting,th,auc)
        scores,reference=extra("chronological_extra_trees",chrono)
        summary["budget"]=[fixed_budget(y[chrono[2]],scores,f) for f in (.05,.10,.20)]
        summary["hindsight"]=best_test_oracle(y[chrono[2]],scores)
        summary["block_bootstrap"]={str(k):moving_block_interval(y[chrono[2]],scores,block=k,n_boot=1200,seed=20261114) for k in (8,16,32)}
        summary["missingness"]=missingness_audit(x,y,rank)
        # Export row-level missingness diagnostic separately, with period labels.
        period=(rank>=627).astype(int);m=np.isnan(x).astype(float)
        mt,me=train_test_split(np.arange(len(y)),test_size=.3,stratify=period,random_state=42)
        probe=LogisticRegression(C=1.0,max_iter=1600,solver="liblinear",random_state=42).fit(m[mt],period[mt])
        with (OUT/"missingness_period_predictions.csv").open("w",newline="") as f:
            w=csv.writer(f);w.writerow(["partition","source_row","chronological_rank","period_label","score"])
            for p,ids in (("train",mt),("test",me)):
                for i,s in zip(ids,probe.predict_proba(m[ids])[:,1]):w.writerow([p,int(i),int(rank[i]),int(period[i]),float(s)])
        tr=chrono[0];keep=np.isnan(x[tr]).mean(axis=0)<.4
        filt=VarianceThreshold(threshold=1e-12).fit(SimpleImputer(strategy="median").fit_transform(x[tr][:,keep]))
        features=np.flatnonzero(keep)[filt.get_support()]
        summary["retained_features"]=features.tolist()
        extra("chronological_filtered",chrono,features=features)
        for seed in range(50):
            parts=random_split(seed);te=parts[2];p,r=extra("random_%02d"%seed,parts)
            early=rank[te]<627; late=~early; yy=y[te]
            row={"seed":seed,"overall_auc":r["auc"],"early_auc":float(roc_auc_score(yy[early],p[early])),"later_auc":float(roc_auc_score(yy[late],p[late])),"timestamp_only_auc":float(roc_auc_score(yy,early.astype(float))),"early_mean":float(p[early].mean()),"later_mean":float(p[late].mean())}
            for key,mask in (("early_failure",early&(yy==1)),("early_pass",early&(yy==0)),("later_failure",late&(yy==1)),("later_pass",late&(yy==0))):row[key]=float(p[mask].mean())
            summary["random_period_diagnostics"].append(row)
            if seed%10==9:print("Random seeds completed",seed+1,flush=True)
        for name,opts in candidates("secom").items():
            if name!="released_extra_trees":family("random42_"+name,random_split(42),opts)
        for name,opts in candidate_sets().items():
            if name!="extra_trees_released_family":
                p,r=family("chronological_"+name,chrono,opts)
                r["row_bootstrap"]=bootstrap_ci(y[chrono[2]],p)
        for seed in range(15):
            extra("chronological_tree_seed_%02d"%seed,chrono,seed=seed)
        for fold,n in enumerate((627,862,1097),1):
            parts=(order[:n],order[n:n+235],order[n+235:n+470])
            for name,opts in candidate_sets().items():family("expanding_%d_%s"%(fold,name),parts,opts)
    hist=ROOT/"real_models/evidence"
    def load(name):return json.loads((hist/name).read_text())
    rr=load("temporal_robustness_report.json");bb=load("secom_block_diagnostics.json");ff=load("final_review_temporal_models.json");cc=load("chrono_baseline_report.json");rc=load("fair_cv_review.json")
    def check(name,actual,expected,tol=5e-9):
        passed=abs(float(actual)-float(expected))<=tol
        summary["reconciliation"].append({"metric":name,"rerun":float(actual),"archived":float(expected),"match":bool(passed)})
    def metrics(name,actual,old,auc="roc_auc",ap="average_precision"):
        check(name+" AUC",actual["auc"],old[auc]);check(name+" AP",actual["ap"],old[ap])
    metrics("chronological",reference,rr["chronological_reference"])
    check("chronological alerts",reference["alerts"],bb["chronological_decision_analysis"]["validation_selected_alerts"])
    check("chronological caught",reference["caught"],bb["chronological_decision_analysis"]["validation_selected_caught"])
    for entry in rr["random_split_distribution"]["individual_seeds"]:
        name="random_%02d"%entry["seed"];metrics(name,summary["models"][name],entry,"test_auc","test_ap")
    for new,old in zip(summary["random_period_diagnostics"],bb["random_split_time_block_decomposition"]["per_seed"]):
        for field in ("overall_auc","early_auc","later_auc","timestamp_only_auc"):check("period %d %s"%(new["seed"],field),new[field],old[field])
        for n,o in (("early_mean","early_mean_failure_score"),("later_mean","later_mean_failure_score"),("early_failure","early_positive_mean_score"),("early_pass","early_negative_mean_score"),("later_failure","later_positive_mean_score"),("later_pass","later_negative_mean_score")):check("period %d %s"%(new["seed"],n),new[n],old[o])
    for new,old in zip(summary["budget"],bb["chronological_decision_analysis"]["fixed_alert_budgets"]):
        for key in ("alerts","caught_failures","failure_f1"):check("budget "+str(new["fraction"])+" "+key,new[key],old[key])
    for key in ("alerts","caught_failures","test_label_selected_best_f1"):check("hindsight "+key,summary["hindsight"][key],bb["chronological_decision_analysis"]["test_label_oracle_threshold_diagnostic"][key])
    for k in ("8","16","32"):
        for i in (0,1):check("bootstrap "+k+" "+str(i),summary["block_bootstrap"][k]["roc_auc_95_ci"][i],ff["original_seed42_chronological"]["block_bootstrap_by_size"][k]["roc_auc_95_ci"][i])
    for k in ("roc_auc","accuracy","majority_period_accuracy"):check("missingness "+k,summary["missingness"]["missing_only_classifier"][k],bb["missingness_time_diagnostic"]["missing_only_classifier"][k])
    check("retained feature count",len(features),bb["chronological_feature_filter_sensitivity"]["retained_features"])
    check("filtered AUC",summary["models"]["chronological_filtered"]["auc"],bb["chronological_feature_filter_sensitivity"]["test_auc"])
    for name,old in cc["methods"].items():
        if name in ("always_pass","always_failure"):continue
        key="chronological_extra_trees" if name=="extra_trees_released_family" else "chronological_"+name
        metrics(key,summary["models"][key],old["test"])
        for k,o in (("f1","failure_f1"),("alerts","predicted_failures")):check(key+" "+k,summary["models"][key][k],old["test"][o])
    for name,old in rc["secom"]["results"].items():
        key="random_42" if name=="released_extra_trees" else "random42_"+name
        metrics(key,summary["models"][key],old["existing_holdout"])
    for entry in ff["chronological_model_seed_repeats"]["per_seed"]:
        key="chronological_tree_seed_%02d"%entry["seed"];metrics(key,summary["models"][key],entry)
    for fold in ff["expanding_origin"]["folds"]:
        for name,old in fold["models"].items():
            key="expanding_%d_%s"%(fold["fold"],name);metrics(key,summary["models"][key],old)
    summary["all_reconciled"]=all(a["match"] for a in summary["reconciliation"])
    (OUT/"report.json").write_text(json.dumps(summary,indent=2)+"\n")
    with (OUT/"SHA256SUMS").open("w") as f:
        for p in sorted(OUT.glob("*")):
            if p.is_file() and p.name!="SHA256SUMS":f.write(hashlib.sha256(p.read_bytes()).hexdigest()+"  "+p.name+"\n")
    print("Reconciliation",sum(a["match"] for a in summary["reconciliation"]),"/",len(summary["reconciliation"]),flush=True)
    if not summary["all_reconciled"]:raise SystemExit("Historical metrics differ; see report.json. Do not substitute silently.")

if __name__=="__main__":main()
