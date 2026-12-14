import { useMemo, useState, useCallback, useRef, useEffect } from 'react';
import { Header } from './components/layout/Header';
import { Sidebar, SpineStrip } from './components/layout/Sidebar';
import { Drawer, ConfirmDialog } from './components/layout/Overlay';
import { JsonDrawer } from './components/JsonDrawer';
import { SectionStatusContext } from './components/sections/sectionContext';
import { useActiveSection } from './hooks/useActiveSection';
import { usePanelLayout, DEFAULT_PANEL_WIDTH } from './hooks/usePanelLayout';
import { useTheme, ThemeContext } from './hooks/useTheme';
import { sectionStatuses } from './utils/sectionStatus';
import { Braces } from 'lucide-react';
import { KpiPanel } from './components/kpi/KpiPanel';
import { ValidationPanel } from './components/validation/ValidationPanel';
import { ImportDialog } from './components/ImportDialog';
import { GitHubPushDialog } from './components/GitHubPushDialog';
import { IdentitySection } from './components/sections/IdentitySection';
import { PropertiesSection } from './components/sections/PropertiesSection';
import { ThemesSection } from './components/sections/ThemesSection';
import { GeospatialSection } from './components/sections/GeospatialSection';
import { TemporalSection } from './components/sections/TemporalSection';
import { ContactsSection } from './components/sections/ContactsSection';
import { DataPolicySection } from './components/sections/DataPolicySection';
import { LinksSection } from './components/sections/LinksSection';
import { OptionalSection } from './components/sections/OptionalSection';
import { useWcmp2Form } from './hooks/useWcmp2Form';
import { useVocabulary } from './hooks/useVocabulary';
import { useValidation } from './hooks/useValidation';
import { scoreRecord } from './utils/kpiScorer';
import { buildRecord, downloadRecord } from './utils/wcmp2Builder';
import { analyzeDraft } from './utils/jsonDraft';
import type { FormState } from './hooks/useWcmp2Form';
import { getValidationEndpoints } from './utils/runtimeConfig';

type PendingAction = 'close' | 'quality' | 'validate' | 'download' | 'import' | 'reset' | 'github';

const SECTION_IDS = [
  'identity', 'properties', 'themes', 'geospatial', 'temporal',
  'contacts', 'datapolicy', 'links', 'optional',
];

export default function App() {
  const { form, update, reset, load } = useWcmp2Form();
  const vocab = useVocabulary();
  const { result: validationResult, validate, clear: clearValidation } = useValidation();
  const [panel, setPanel] = useState<null | 'quality' | 'json' | 'validation'>(null);
  const [showReset, setShowReset] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [showGitHub, setShowGitHub] = useState(false);
  const [showUpdatePrompt, setShowUpdatePrompt] = useState(false);
  const awaitingFirstEdit = useRef(false);

  const record = useMemo(() => buildRecord(form), [form]);
  const kpi = useMemo(() => scoreRecord(form), [form]);
  const sections = useMemo(() => sectionStatuses(form), [form]);
  const activeId = useActiveSection(SECTION_IDS);
  const closePanel = useCallback(() => setPanel(null), []);
  const layout = usePanelLayout();
  const { choice: themeChoice, theme, setChoice: setThemeChoice } = useTheme();

  // ── Record JSON editing ────────────────────────────────────────────────
  // The draft holds what the user typed in the JSON panel, and the JSON it
  // started from. Until they type, the panel simply shows the live record.
  const json = useMemo(() => JSON.stringify(record, null, 2), [record]);
  const [draft, setDraft] = useState<{ text: string; base: string } | null>(null);
  const draftDirty = draft !== null && draft.text !== draft.base;
  const jsonDirty = panel === 'json' && draftDirty;
  const jsonText = draftDirty ? draft.text : json;
  const jsonAnalysis = useMemo(() => analyzeDraft(jsonText), [jsonText]);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);

  const editJson = (text: string) =>
    setDraft(d => ({ text, base: d && d.text !== d.base ? d.base : json }));
  const discardJson = () => setDraft(null);
  /** Loads the draft into the form. Returns the saved record, or null if it can't be saved. */
  const saveJson = () => {
    const saved = jsonAnalysis.form;
    if (!saved) return null;
    load(saved);
    awaitingFirstEdit.current = false;
    setDraft(null);
    return buildRecord(saved);
  };

  // Warn before leaving the page with unsaved JSON edits.
  useEffect(() => {
    if (!jsonDirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [jsonDirty]);
  const sidePanelWidth = panel === 'json' ? layout.panelWidth : DEFAULT_PANEL_WIDTH;
  const editorPush = panel === 'json' || panel === 'validation' ? layout.pushFor(sidePanelWidth) : 0;

  // Intercepts the first user edit after an import and asks about the updated timestamp.
  const handleUpdate = useCallback(<K extends keyof FormState>(key: K, value: FormState[K]) => {
    update(key, value);
    if (awaitingFirstEdit.current && key !== 'updated') {
      awaitingFirstEdit.current = false;
      setShowUpdatePrompt(true);
    }
  }, [update]);

  const handleValidate = async (rec = record) => {
    setPanel('validation');
    await validate(rec);
  };

  const handleDownload = (rec = record) => downloadRecord(rec);

  /** Carries out an action; `rec` is the record to act on (the just-saved one, after a save). */
  const runAction = (action: PendingAction, rec = record) => {
    switch (action) {
      case 'close': setDraft(null); setPanel(null); break;
      case 'quality': setDraft(null); setPanel('quality'); break;
      case 'validate': setDraft(null); void handleValidate(rec); break;
      case 'download': handleDownload(rec); break;
      case 'import': setShowImport(true); break;
      case 'reset': setShowReset(true); break;
      case 'github': setShowGitHub(true); break;
    }
  };

  /** Runs an action, first asking what to do with unsaved JSON edits. */
  const guard = (action: PendingAction) => {
    if (jsonDirty) setPendingAction(action);
    else runAction(action);
  };

  const handleReset = () => {
    reset();
    awaitingFirstEdit.current = false;
    setShowReset(false);
    window.scrollTo({ top: 0 });
  };

  const handleImport = (importedForm: FormState) => {
    load(importedForm);
    setShowImport(false);
    awaitingFirstEdit.current = true;
  };

  const handleUpdatePromptYes = () => {
    update('updated', new Date().toISOString().slice(0, 19));
    setShowUpdatePrompt(false);
  };

  const handleUpdatePromptNo = () => {
    setShowUpdatePrompt(false);
  };

  return (
    <ThemeContext.Provider value={theme}>
    <div className="min-h-screen bg-paper">
      <a
        href="#identity"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[1300] focus:bg-white focus:px-3 focus:py-2 focus:rounded-md focus:shadow-lift"
      >
        Skip to the form
      </a>

      <Header
        title={form.title}
        recordId={form.id}
        onValidate={() => guard('validate')}
        onDownload={() => guard('download')}
        onReset={() => guard('reset')}
        onImport={() => guard('import')}
        onPushToGitHub={() => guard('github')}
        themeChoice={themeChoice}
        onThemeChange={setThemeChoice}
        validating={validationResult.loading}
      />

      <SpineStrip sections={sections} activeId={activeId} kpi={kpi} onShowQuality={() => guard('quality')} />

      <div
        className={`flex max-w-[1480px] mx-auto ${editorPush ? 'max-w-none' : ''}`}
        style={editorPush ? { marginRight: editorPush } : undefined}
      >
        <Sidebar sections={sections} activeId={activeId} kpi={kpi} onShowQuality={() => guard('quality')} />

        <main className="flex-1 min-w-0 px-0 md:px-8 md:py-8">
          <SectionStatusContext.Provider value={sections}>
            <div className="sheet max-w-[760px] mx-auto bg-white md:rounded-lg shadow-sheet">
              <IdentitySection form={form} update={handleUpdate} />
              <PropertiesSection form={form} update={handleUpdate} resourceTypes={vocab.resourceTypes} />
              <ThemesSection form={form} update={handleUpdate} disciplines={vocab.disciplines} />
              <GeospatialSection form={form} update={handleUpdate} />
              <TemporalSection form={form} update={handleUpdate} />
              <ContactsSection form={form} update={handleUpdate} contactRoles={vocab.contactRoles} />
              <DataPolicySection form={form} update={handleUpdate} />
              <LinksSection form={form} update={handleUpdate} linkRelations={vocab.linkRelations} />
              <OptionalSection form={form} update={handleUpdate} />
            </div>
          </SectionStatusContext.Provider>

          <footer className="max-w-[760px] mx-auto px-5 sm:px-0 py-8 text-xs text-gray-500 space-y-1">
            <p>
              WMO Core Metadata Profile 2 editor. Records are validated by{' '}
              <a href={getValidationEndpoints().apiRoot} target="_blank" rel="noreferrer" className="underline hover:text-ink">
                {new URL(getValidationEndpoints().apiRoot).host}
              </a>
              .
            </p>
            <p>
              Source code on{' '}
              <a href="https://github.com/6a6d74/wcmp2-editor" target="_blank" rel="noreferrer" className="underline hover:text-ink">
                GitHub
              </a>
              .
            </p>
          </footer>
        </main>

        <aside
          className={`${panel && panel !== 'quality' ? 'hidden' : 'hidden xl:block'} sticky top-[68px] h-[calc(100vh-68px)] w-80 shrink-0 overflow-y-auto border-l border-gray-200`}
          aria-label="Quality guidance"
        >
          <KpiPanel kpi={kpi} sections={sections} activeId={activeId} />
          <div className="px-5 pb-8">
            <button
              type="button"
              onClick={() => setPanel('json')}
              className="flex items-center gap-2 text-sm font-medium text-blue-700 hover:underline"
            >
              <Braces size={15} /> View record JSON
            </button>
          </div>
        </aside>
      </div>

      {panel === 'quality' && (
        <Drawer title="Quality score" onClose={closePanel}>
          <KpiPanel kpi={kpi} sections={sections} activeId={activeId} />
          <div className="px-5 pb-8">
            <button
              type="button"
              onClick={() => setPanel('json')}
              className="flex items-center gap-2 text-sm font-medium text-blue-700 hover:underline"
            >
              <Braces size={15} /> View record JSON
            </button>
          </div>
        </Drawer>
      )}

      {panel === 'json' && (
        <JsonDrawer
          text={jsonText}
          onChange={editJson}
          analysis={jsonAnalysis}
          dirty={draftDirty}
          formChangedSinceEdit={draftDirty && draft.base !== json}
          onSave={saveJson}
          onDiscard={discardJson}
          onDownload={() => handleDownload()}
          onClose={() => guard('close')}
          width={layout.panelWidth}
          resize={
            layout.canResize
              ? { min: layout.minPanelWidth, max: layout.maxPanelWidth, onResize: layout.setPanelWidth }
              : undefined
          }
        />
      )}

      {panel === 'validation' && (
        <ValidationPanel
          result={validationResult}
          sections={sections}
          onClose={() => {
            closePanel();
            clearValidation();
          }}
        />
      )}

      {pendingAction && (
        <ConfirmDialog
          title="Save your changes to the record JSON?"
          confirmLabel="Save changes"
          confirmDisabled={!jsonAnalysis.form}
          alternative={{
            label: 'Discard changes',
            onClick: () => {
              const action = pendingAction;
              setPendingAction(null);
              discardJson();
              runAction(action);
            },
          }}
          cancelLabel="Keep editing"
          onConfirm={() => {
            const action = pendingAction;
            const saved = saveJson();
            setPendingAction(null);
            if (saved) runAction(action, saved);
          }}
          onCancel={() => setPendingAction(null)}
        >
          {jsonAnalysis.form ? (
            <>You've edited the record JSON. Save your changes to update the form, or discard them.</>
          ) : (
            <>
              Your changes can't be saved yet:{' '}
              {jsonAnalysis.syntax
                ? `the JSON is not valid${jsonAnalysis.syntax.line ? ` (line ${jsonAnalysis.syntax.line})` : ''}`
                : jsonAnalysis.blocking[0]?.replace(/\.$/, '')}
              . Keep editing to fix it, or discard your changes.
            </>
          )}
        </ConfirmDialog>
      )}

      {showReset && (
        <ConfirmDialog
          title="Reset the record?"
          confirmLabel="Reset record"
          cancelLabel="Keep editing"
          danger
          onConfirm={handleReset}
          onCancel={() => setShowReset(false)}
        >
          Every field will be cleared. Download the JSON first if you want to keep this version.
        </ConfirmDialog>
      )}

      {showImport && (
        <ImportDialog
          onImport={handleImport}
          onClose={() => setShowImport(false)}
        />
      )}

      {showGitHub && (
        <GitHubPushDialog
          record={record}
          form={form}
          onClose={() => setShowGitHub(false)}
        />
      )}

      {showUpdatePrompt && (
        <ConfirmDialog
          title="Update the record's timestamp?"
          confirmLabel="Update to now"
          cancelLabel="Keep existing"
          onConfirm={handleUpdatePromptYes}
          onCancel={handleUpdatePromptNo}
        >
          You've started editing an imported record. Set its <strong className="text-ink">updated</strong> date-time to now?
        </ConfirmDialog>
      )}
    </div>
    </ThemeContext.Provider>
  );
}
