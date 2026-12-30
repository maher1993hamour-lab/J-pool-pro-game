import {ArrowLeft, ArrowRight, CheckCircle2, Lock, ShieldCheck, Sparkles, Star} from 'lucide-react';
import type {Language} from '../../types';
import type {AncientWorldsSave, ArtifactDefinition} from './types';
import {ANCIENT_REGIONS, EXCAVATION_STAGES, getRankForXp} from './worldData';

interface NotebookMuseumViewProps {
  lang: Language;
  save: AncientWorldsSave;
  onInspectArtifact: (artifact: ArtifactDefinition) => void;
  onStartStage: (stageNumber: number) => void;
  onBack: () => void;
}

export function NotebookMuseumView({
  lang,
  save,
  onInspectArtifact,
  onStartStage,
  onBack,
}: NotebookMuseumViewProps) {
  const isAr = lang === 'ar';
  const BackIcon = isAr ? ArrowRight : ArrowLeft;

  const rank = getRankForXp(save.xp);
  const completedCount = EXCAVATION_STAGES.filter((s) => save.stages[s.stageNumber]?.completed).length;

  return (
    <div className="h-full overflow-y-auto px-4 py-5 sm:px-8 sm:py-7">
      <div className="mx-auto max-w-5xl space-y-6 pb-16">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-700/50 pb-4">
          <div className="space-y-1">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300 hover:text-amber-200"
            >
              <BackIcon className="h-3.5 w-3.5" />
              <span>{isAr ? 'العودة إلى قائمة المراحل' : 'Back to Stages'}</span>
            </button>
            <h2 className="text-2xl font-extrabold text-slate-50">
              {isAr ? 'المتحف الذهبي للآثار النادرة' : 'Golden Museum of Rare Antiquities'}
            </h2>
            <p className="text-xs text-slate-400">
              {isAr ? `${rank.ar} · المستوى ${rank.level}` : `${rank.en} · Level ${rank.level}`}
              <span className="mx-2">·</span>
              <span className="tabular-nums">{save.xp} XP</span>
              <span className="mx-2">·</span>
              <span className="font-semibold text-amber-300 tabular-nums">
                {completedCount} / {EXCAVATION_STAGES.length} {isAr ? 'تحفة مكتشفة' : 'Discovered'}
              </span>
            </p>
          </div>

          <div className="flex max-w-sm items-center gap-2 rounded-xl border border-slate-700/60 bg-[#0d1624] px-3 py-2 text-[11px] text-slate-300">
            <ShieldCheck className="h-4 w-4 shrink-0 text-sky-400" />
            <span>
              {isAr
                ? 'تعرض هذه القاعة 15 تحفة أثرية رقمية عبر مصر وبلاد الشام والرافدين.'
                : 'Displays 15 rare digital replicas across Egypt, The Levant & Mesopotamia.'}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {EXCAVATION_STAGES.map((stage) => {
            const rec = save.stages[stage.stageNumber];
            const unlocked = rec?.completed;
            const stageAvailable = stage.stageNumber <= save.unlockedStage;
            const region = ANCIENT_REGIONS[stage.regionId];

            return (
              <div
                key={stage.id}
                className={`flex flex-col justify-between gap-3 rounded-2xl border p-4 transition ${
                  unlocked
                    ? 'border-amber-400/50 bg-[#141f31] shadow-[0_0_24px_rgba(245,158,11,0.1)]'
                    : 'border-slate-800 bg-[#0c1320] opacity-85'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className={`rounded-md border px-2 py-0.5 font-semibold ${region.badgeClass}`}>
                      {isAr ? region.name.ar : region.name.en}
                    </span>
                    <div className="flex items-center gap-1">
                      <span className="text-slate-400 tabular-nums">
                        {isAr ? `المرحلة ${stage.stageNumber}` : `Stage ${stage.stageNumber}`}
                      </span>
                      {unlocked ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                      ) : (
                        <Lock className="h-3.5 w-3.5 text-slate-500" />
                      )}
                    </div>
                  </div>

                  <h3 className="text-sm font-extrabold text-slate-100">
                    {unlocked
                      ? isAr
                        ? stage.artifact.name.ar
                        : stage.artifact.name.en
                      : isAr
                        ? `أثر غامض — ${stage.title.ar}`
                        : `Mystery Artifact — ${stage.title.en}`}
                  </h3>

                  <p className="text-xs leading-relaxed text-slate-400">
                    {unlocked
                      ? isAr
                        ? stage.artifact.probableUse.ar
                        : stage.artifact.probableUse.en
                      : isAr
                        ? `أكمل المرحلة ${stage.stageNumber} بنسبة تنظيف 100% لإضافة هذه التحفة إلى المتحف.`
                        : `Complete Stage ${stage.stageNumber} to 100% clean to add this artifact.`}
                  </p>
                </div>

                {unlocked ? (
                  <div className="flex items-center justify-between gap-2 border-t border-slate-700/40 pt-3">
                    <div className="flex items-center gap-0.5 text-amber-300">
                      {[1, 2, 3].map((st) => (
                        <Star
                          key={st}
                          className={`h-3.5 w-3.5 ${st <= (rec?.stars ?? 1) ? 'fill-amber-300' : 'text-slate-600'}`}
                        />
                      ))}
                      <span className="ms-1.5 text-[11px] text-slate-300 tabular-nums">
                        {rec?.bestIntegrity ?? 100}%
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onInspectArtifact(stage.artifact)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/50 bg-amber-400/15 px-3 py-1.5 text-xs font-bold text-amber-200 transition hover:bg-amber-400 hover:text-slate-950"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>{isAr ? 'معاينة 3D' : 'Inspect 3D'}</span>
                    </button>
                  </div>
                ) : (
                  <div className="border-t border-slate-800/80 pt-3">
                    <button
                      type="button"
                      disabled={!stageAvailable}
                      onClick={() => onStartStage(stage.stageNumber)}
                      className="w-full rounded-lg border border-amber-400/40 bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-amber-200 transition hover:bg-amber-400 hover:text-slate-950 disabled:cursor-not-allowed disabled:border-slate-800 disabled:bg-slate-900 disabled:text-slate-500"
                    >
                      {stageAvailable
                        ? isAr
                          ? 'ابدأ التنقيب الآن'
                          : 'Excavate Now'
                        : isAr
                          ? `تُفتح بعد المرحلة ${stage.stageNumber - 1}`
                          : `Unlock via Stage ${stage.stageNumber - 1}`}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
