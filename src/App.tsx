import { useEffect, useState } from 'react';
import {
  Activity,
  ClipboardCheck,
  CalendarDays,
  GraduationCap,
  FileText,
  Contact,
  ListChecks,
  BookOpen,
  Eye,
  MessagesSquare,
  Trophy,
} from 'lucide-react';
import TaskManager, { readTasks, STORAGE_KEY, type Task } from './TaskManager';
import MorningBrief from './MorningBrief';
import DutyGuide from './DutyGuide';
import TeacherProfiles from './TeacherProfiles';
import ActivitiesInventory from './ActivitiesInventory';
import AchievementRegister from './AchievementRegister';
import Reports from './Reports';
import StorageRecovery from './StorageRecovery';
import { inspectStartupStorage } from './storage-safety';
import PlanLibrary from './PlanLibrary';
import ScheduleManager from './ScheduleManager';
import TechnicalFollowup from './TechnicalFollowup';
import AssessmentTracking from './AssessmentTracking';
import ProfessionalDevelopment from './ProfessionalDevelopment';
import AppBackupTools from './AppBackupTools';
import PlanSectionActivities from './PlanSectionActivities';
import SectionRegister from './SectionRegister';
import SupervisoryVisits from './SupervisoryVisits';
import { emptySupervisoryVisitForm, hasUnsavedVisitChanges, type SupervisoryVisit, type SupervisoryVisitForm } from './supervisory-visits-model';
import { PLAN_DESTINATIONS, type PlanDestination } from './plan-routing';
import { PLAN_STORAGE_KEY, readPlans, type Plan } from './plan-model';
const NAV_GROUPS = [
  ['اليوم', [['الرئيسية', Activity]]],
  [
    'المعلمون والإشراف',
    [
      ['ملفات المعلمين', Contact],
      ['الزيارات الإشرافية', Eye],
      ['الاجتماعات الدورية', MessagesSquare],
      ['الإنماء المهني', GraduationCap],
      ['المتابعة الفنية', BookOpen],
    ],
  ],
  ['الخطط والجداول', [['الخطط والمهام', ListChecks], ['الجداول والاحتياط', CalendarDays]]],
  ['الطلبة والتحصيل', [['الاختبارات والتحصيل', ClipboardCheck], ['الأنشطة والجرد', Trophy]]],
  ['التوثيق', [['التقارير', FileText]]],
] as const;
/** أقسام فرعية تظهر كأزرار داخل قسمها الرئيسي بدل القائمة الجانبية. */
const SUBTABS: Record<string, Array<[string, string]>> = {
  'الخطط والمهام': [['الخطط والمهام', 'المهام'], ['مكتبة الخطط', 'مكتبة الخطط']],
  'الزيارات الإشرافية': [['الزيارات الإشرافية', 'الإشرافية'], ['الزيارات المتبادلة', 'المتبادلة']],
  'الاختبارات والتحصيل': [['الاختبارات والتحصيل', 'الاختبارات'], ['رفع المستوى التحصيلي', 'رفع المستوى التحصيلي']],
  'التقارير': [['التقارير', 'التقارير'], ['الإنجازات والشواهد', 'الإنجازات والشواهد']],
};
const parentOf = (tab: string) => Object.keys(SUBTABS).find((k) => SUBTABS[k].some(([id]) => id === tab)) ?? tab;
export default function App() {
  const [issues] = useState(inspectStartupStorage);
  return issues.length ? <StorageRecovery issues={issues} /> : <Workspace />;
}
function Workspace() {
  const [tab, setTab] = useState<string>('الرئيسية');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [tasks, setTasks] = useState<Task[]>(readTasks);
  const [plans, setPlans] = useState<Plan[]>(readPlans);
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);
  const [focusedActivityId, setFocusedActivityId] = useState<string | null>(null);
  const [visitLink, setVisitLink] = useState<{ planId: string; activityId: string } | null>(null);
  const [visitForm, setVisitForm] = useState<SupervisoryVisitForm>(emptySupervisoryVisitForm);
  const [visitEditing, setVisitEditing] = useState<SupervisoryVisit | null>(null);
  const visitDraftChanged = hasUnsavedVisitChanges(visitForm, visitEditing);
  const [planCreateRequested, setPlanCreateRequested] = useState(false);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  }, [tasks]);
  useEffect(() => {
    localStorage.setItem(PLAN_STORAGE_KEY, JSON.stringify(plans));
  }, [plans]);
  useEffect(() => {
    if (!visitDraftChanged) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [visitDraftChanged]);
  useEffect(() => {
    const syncPlans = (event: StorageEvent) => {
      if (event.key !== PLAN_STORAGE_KEY) return;
      if (event.newValue === null) { setPlans([]); return; }
      try {
        if (Array.isArray(JSON.parse(event.newValue))) setPlans(readPlans());
      } catch { /* Keep the current view if another tab writes invalid data. */ }
    };
    window.addEventListener('storage', syncPlans);
    return () => window.removeEventListener('storage', syncPlans);
  }, []);
  const navSection = parentOf(tab);
  const subtabs = SUBTABS[navSection] && (
    <div className="plans-subtabs" role="group" aria-label={'عرض ' + navSection}>
      {SUBTABS[navSection].map(([id, label]) => (
        <button key={id} type="button" aria-pressed={tab === id} className={tab === id ? 'active' : ''} onClick={() => setTab(id)}>
          {label}
        </button>
      ))}
    </div>
  );

  return (
    <div className="layout">
      <aside>
        <h2>
          <Activity /> نبض الإنجاز
        </h2>
        <p>منظومة المعلم الأول</p>
        <nav className="desktop-navigation" aria-label="الأقسام الرئيسية">
          {NAV_GROUPS.map(([group, items]) => (
            <div className="nav-group" key={group}>
              <p className="nav-group-label">{group}</p>
              {items.map(([s, Icon]) => (
                <button
                  className={navSection === s ? 'active' : ''}
                  aria-current={navSection === s ? 'page' : undefined}
                  key={s}
                  onClick={() => setTab(s)}
                >
                  <Icon size={18} aria-hidden="true" />
                  {s}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <div className="mobile-navigation">
          <button
            className="mobile-menu-trigger"
            type="button"
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-sections"
            onClick={() => setMobileMenuOpen((v) => !v)}
            onKeyDown={(event) => {
              if (event.key === 'Escape') setMobileMenuOpen(false);
            }}
          >
            <span className="mobile-current-section">{navSection}</span>
            <span className="mobile-menu-label">
              {mobileMenuOpen ? 'إغلاق الأقسام' : 'عرض الأقسام'}{' '}
              <span aria-hidden="true">{mobileMenuOpen ? '⌃' : '⌄'}</span>
            </span>
          </button>
          {mobileMenuOpen && (
            <nav id="mobile-sections" className="mobile-section-list" aria-label="أقسام الهاتف">
              {NAV_GROUPS.map(([group, items]) => (
                <div className="nav-group" key={group}>
                  <p className="nav-group-label">{group}</p>
                  {items.map(([s, Icon]) => (
                    <button
                      key={s}
                      type="button"
                      className={navSection === s ? 'active' : ''}
                      aria-current={navSection === s ? 'page' : undefined}
                      onClick={() => {
                        setTab(s);
                        setMobileMenuOpen(false);
                      }}
                    >
                      <Icon size={18} aria-hidden="true" />
                      {s}
                    </button>
                  ))}
                </div>
              ))}
            </nav>
          )}
        </div>
      </aside>
      <main>
        <header>
          <h1>{tab}</h1>
        </header>
        {subtabs}
        {tab === 'الرئيسية' ? (
          <>
            <MorningBrief tasks={tasks} plans={plans} onAddTask={(task) => setTasks((old) => [task, ...old])} navigate={(section, planId, activityId) => {
              if (planId) { setSelectedPlanId(planId); setFocusedActivityId(activityId ?? null); setPlanCreateRequested(false); }
              setTab(section); setMobileMenuOpen(false);
            }} />
            <AppBackupTools plans={plans} setPlans={setPlans} setTasks={setTasks} />
          </>
        ) : tab === 'التقارير' ? (
          <Reports tasks={tasks} plans={plans} />
        ) : tab === 'الإنجازات والشواهد' ? (
          <AchievementRegister tasks={tasks} plans={plans} navigate={(section, planId, activityId) => {
            if (planId) { setSelectedPlanId(planId); setFocusedActivityId(activityId ?? null); setPlanCreateRequested(false); }
            setTab(section); setMobileMenuOpen(false);
          }} />
        ) : tab === 'مكتبة الخطط' ? (
          <PlanLibrary
            plans={plans}
            setPlans={setPlans}
            selectedId={selectedPlanId}
            onSelect={setSelectedPlanId}
            createRequested={planCreateRequested}
            onCreateHandled={() => setPlanCreateRequested(false)}
            focusedActivityId={focusedActivityId}
            onFocusHandled={() => setFocusedActivityId(null)}
          />
        ) : tab === 'الخطط والمهام' ? (
          <TaskManager tasks={tasks} setTasks={setTasks} />
        ) : tab === 'الجداول والاحتياط' ? (
          <ScheduleManager />
        ) : tab === 'المتابعة الفنية' ? (
          <TechnicalFollowup />
        ) : tab === 'الاختبارات والتحصيل' ? (
          <AssessmentTracking />
        ) : tab === 'الإنماء المهني' ? (
          <>
            <PlanSectionActivities plans={plans} destination="الإنماء المهني" onOpenPlan={(id, activityId) => {
              setSelectedPlanId(id);
              setFocusedActivityId(activityId);
              setPlanCreateRequested(false);
              setTab('مكتبة الخطط');
            }} />
            <ProfessionalDevelopment />
          </>
        ) : tab === 'الزيارات الإشرافية' ? (
          <>
            <PlanSectionActivities plans={plans} destination="الزيارات الإشرافية" onOpenPlan={(id, activityId) => {
              setSelectedPlanId(id);
              setFocusedActivityId(activityId);
              setPlanCreateRequested(false);
              setTab('مكتبة الخطط');
            }} onLinkVisit={(planId, activityId) => setVisitLink({ planId, activityId })} />
            <SupervisoryVisits plans={plans} requestedLink={visitLink} form={visitForm} setForm={setVisitForm} editing={visitEditing} setEditing={setVisitEditing} onLinkHandled={() => setVisitLink(null)} onOpenPlan={(id, activityId) => {
              setSelectedPlanId(id);
              setFocusedActivityId(activityId);
              setPlanCreateRequested(false);
              setTab('مكتبة الخطط');
            }} />
          </>
        ) : tab === 'الأنشطة والجرد' ? (
          <ActivitiesInventory />
        ) : tab === 'ملفات المعلمين' ? (
          <TeacherProfiles plans={plans} onNavigate={(section) => { setTab(section); setMobileMenuOpen(false); }} />
        ) : tab === 'دليل الواجبات' ? (
          <DutyGuide tasks={tasks} plans={plans} onNavigate={(section) => { setTab(section); setMobileMenuOpen(false); }} />
        ) : PLAN_DESTINATIONS.includes(tab as PlanDestination) ? (
          <SectionRegister key={tab} plans={plans} setPlans={setPlans} destination={tab as 'الاجتماعات الدورية' | 'الزيارات المتبادلة' | 'رفع المستوى التحصيلي'} onOpenPlan={(id, activityId) => {
            setSelectedPlanId(id);
            setFocusedActivityId(activityId);
            setPlanCreateRequested(false);
            setTab('مكتبة الخطط');
          }} />
        ) : (
          <section className="card">
            <h2>{tab}</h2>
            <p>هذا القسم معتمد ضمن نطاق المشروع، ولم تُنفذ وظائفه بعد.</p>
          </section>
        )}
        <footer>نبض الإنجاز © مستقل عن مسار</footer>
      </main>
    </div>
  );
}
