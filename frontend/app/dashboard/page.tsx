"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import ContentSubmissionForm from "@/components/content-submission-form";
import OutputTypeSelector from "@/components/output-type-selector";
import GenerationControls from "@/components/generation-controls";
import OutputPreviewCard from "@/components/output-preview-card";
import PublishModal from "@/components/publish-modal";
import AccountManager from "@/components/account-manager";
import { Button } from "@/components/ui/button";
import {
  listOutputTypes,
  generateOutputs,
  generateFromMedia,
  listConnectedAccounts,
  completeOAuthCallback,
  clearAccessToken,
  getCurrentUser,
  getSubmissionHistory,
  getSubmission,
  type SubmissionSummary,
  type AuthUser,
  type GenerationParams,
  type ConnectedAccount,
} from "@/lib/api-client";
import { OUTPUT_TYPE_LABELS } from "@/lib/constants";
import { Shield, Sparkles, CheckCircle2 } from "lucide-react";

interface OutputResult {
  status: "done" | "failed";
  data?: Record<string, unknown>;
  error?: string;
}

export default function Dashboard() {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [historyCount, setHistoryCount] = useState(0);
  const [history, setHistory] = useState<SubmissionSummary[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [openingHistoryId, setOpeningHistoryId] = useState<string | null>(null);
  const [sourceContent, setSourceContent] = useState("");
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  // The supported types are part of the dashboard contract, so render them
  // immediately instead of leaving this panel empty during backend startup.
  const [availableTypes, setAvailableTypes] = useState<string[]>(() => Object.keys(OUTPUT_TYPE_LABELS));
  const [selectedTypes, setSelectedTypes] = useState<string[]>([]);
  const [params, setParams] = useState<GenerationParams>({});
  const [results, setResults] = useState<Record<string, OutputResult | { status: "generating" }>>({});
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Accounts & Publishing states
  const [accounts, setAccounts] = useState<ConnectedAccount[]>([]);
  const [isAccountManagerOpen, setIsAccountManagerOpen] = useState(false);
  const [activePublish, setActivePublish] = useState<{
    outputType: string;
    data: Record<string, unknown>;
  } | null>(null);
  const [bannerNotice, setBannerNotice] = useState<string | null>(null);

  useEffect(() => {
    getCurrentUser()
      .then(setUser)
      .catch(() => router.replace("/signin"));
  }, [router]);

  async function refreshAccounts() {
    try {
      const list = await listConnectedAccounts();
      setAccounts(list);
    } catch {
      // Backend may be unavailable during initial spinup
    }
  }

  // Load available deliverables and connected accounts
  useEffect(() => {
    listOutputTypes()
      .then((types) => {
        if (types.length > 0) setAvailableTypes(types);
      })
      .catch(() => {
        // Keep the built-in options visible. Generation will still provide a
        // clear error if the backend has not finished starting.
      });

    refreshAccounts();
    getSubmissionHistory().then((items) => { setHistory(items); setHistoryCount(items.length); }).catch(() => undefined);

    // Check for incoming OAuth callback in URL
    if (typeof window !== "undefined") {
      const searchParams = new URLSearchParams(window.location.search);
      const code = searchParams.get("code");
      const state = searchParams.get("state");
      const platformParam = searchParams.get("oauth") || searchParams.get("platform");
      const connectedPlatform = searchParams.get("connected");
      const oauthError = searchParams.get("oauth_error");

      if (connectedPlatform) {
        setBannerNotice(`Successfully connected ${connectedPlatform === "gmail" ? "Gmail" : "LinkedIn"} account!`);
        refreshAccounts();
        window.history.replaceState({}, document.title, window.location.pathname);
        return;
      }

      if (oauthError) {
        setError(`OAuth connection failed: ${oauthError}`);
        window.history.replaceState({}, document.title, window.location.pathname);
        return;
      }

      if (code && state && platformParam) {
        const platform = platformParam.toLowerCase() === "gmail" ? "gmail" : "linkedin";

        completeOAuthCallback(platform, code, state)
          .then((res) => {
            setBannerNotice(
              `Successfully connected ${
                res.account?.platform === "linkedin" ? "LinkedIn"
                : "Gmail"
              } account (${res.account?.account_name})!`
            );
            refreshAccounts();
          })
          .catch((err) => {
            setError(`OAuth connection failed: ${err.message}`);
          })
          .finally(() => {
            // Clean browser URL query string
            window.history.replaceState({}, document.title, window.location.pathname);
          });
      }
    }
  }, []);

  async function handleGenerate() {
    const usingMedia = !!mediaFile;
    if ((!usingMedia && !sourceContent.trim()) || selectedTypes.length === 0) return;

    setError(null);
    setGenerating(true);
    setResults(Object.fromEntries(selectedTypes.map((t) => [t, { status: "generating" as const }])));

    try {
      const response = usingMedia
        ? await generateFromMedia(mediaFile!, selectedTypes, params)
        : await generateOutputs({ source_content: sourceContent, output_types: selectedTypes, params });
      setResults(response.results);
      getSubmissionHistory().then((items) => { setHistory(items); setHistoryCount(items.length); }).catch(() => undefined);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Generation failed");
    } finally {
      setGenerating(false);
    }
  }

  async function openHistory(submissionId: string) {
    setOpeningHistoryId(submissionId);
    try {
      const saved = await getSubmission(submissionId);
      setSourceContent(saved.source_content.startsWith("[media upload:") ? "" : saved.source_content);
      setParams(saved.params ?? {});
      setResults(Object.fromEntries(saved.outputs.map((output) => [output.output_type, output])));
      setBannerNotice("Saved transformation loaded into your workspace.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not open saved transformation");
    } finally {
      setOpeningHistoryId(null);
    }
  }

  const hasSource = mediaFile !== null || sourceContent.trim().length > 0;
  const canGenerate = hasSource && selectedTypes.length > 0 && !generating;

  return (
    <main className="mx-auto max-w-6xl space-y-7 px-6 py-8 sm:px-8">
      {/* Top Header & Connected Accounts Bar */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-center">
        <div>
          <div className="mb-1 text-xs font-bold uppercase tracking-[0.22em] text-indigo-600">ContentForge</div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            CONTENT FORGE
          </h1>
          <p className="mt-1 text-base text-slate-500">
            Content Regeneration Platform
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden text-right sm:block"><p className="text-sm font-semibold text-slate-800">{user?.display_name}</p><p className="text-xs text-slate-500">{historyCount} saved transformations</p></div>
          <Button variant="outline" onClick={() => setIsAccountManagerOpen(true)} className="gap-2 border-gray-200 text-sm font-medium hover:bg-gray-50"><Shield className="h-4 w-4 text-accent" /> Accounts ({accounts.length})</Button>
          <Button variant="ghost" onClick={() => { clearAccessToken(); router.push("/signin"); }} className="text-slate-500">Sign out</Button>
        </div>
      </div>

      <section className="overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-600 via-indigo-600 to-violet-700 px-6 py-7 text-white shadow-lg shadow-indigo-200 sm:px-8 sm:py-9">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-indigo-100">Your ideas, amplified</p>
        <h2 className="mt-2 max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl">One source. Endless ways to make it matter.</h2>
        <p className="mt-3 max-w-2xl text-base leading-7 text-indigo-100 sm:text-lg">Bring your raw thinking. ContentForge turns it into polished deliverables your audience is ready to use.</p>
      </section>

      {bannerNotice && (
        <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 flex-shrink-0" />
            <span>{bannerNotice}</span>
          </div>
          <button
            onClick={() => setBannerNotice(null)}
            className="text-xs font-semibold text-emerald-700 hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      <ContentSubmissionForm
        value={sourceContent}
        onChange={setSourceContent}
        mediaFile={mediaFile}
        onMediaFileChange={setMediaFile}
      />

      <OutputTypeSelector
        availableTypes={availableTypes}
        selected={selectedTypes}
        onChange={setSelectedTypes}
      />

      <GenerationControls params={params} onChange={setParams} />

      <div className="flex items-center gap-3">
        <Button onClick={handleGenerate} disabled={!canGenerate} className="gap-2">
          {generating ? (
            "Transforming Content..."
          ) : (
            <>
              <Sparkles className="h-4 w-4" /> Generate Deliverables
            </>
          )}
        </Button>
        {error && <span className="text-sm text-red-600">{error}</span>}
      </div>

      {Object.keys(results).length > 0 && (
        <div className="space-y-4 pt-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900">Generated Deliverables</h2>
            <p className="text-xs text-gray-500">Edit and publish deliverables independently</p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {Object.entries(results).map(([type, result]) => (
              <OutputPreviewCard
                key={type}
                outputType={type}
                result={result}
                onPublishClick={(outputType, data) => setActivePublish({ outputType, data })}
              />
            ))}
          </div>
        </div>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col justify-between gap-2 border-b border-slate-100 pb-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-indigo-600">Your library</p>
            <h2 className="mt-1 text-xl font-bold text-slate-900">Recent transformations</h2>
            <p className="mt-1 text-sm text-slate-500">Every generation is saved to your private workspace.</p>
          </div>
          <span className="text-sm font-medium text-slate-400">{history.length} saved</span>
        </div>
        {history.length === 0 ? (
          <div className="py-8 text-center text-sm text-slate-500">Your first transformation will appear here.</div>
        ) : (
          <div className="divide-y divide-slate-100">
            {history.map((item) => (
              <div key={item.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-800">{item.source_content || "Media transformation"}</p>
                  <p className="mt-1 text-xs text-slate-500">{new Date(item.created_at).toLocaleString()} · {item.output_count} deliverable{item.output_count === 1 ? "" : "s"}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">{item.output_types.map((type) => <span key={type} className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600">{type.replaceAll("_", " ")}</span>)}</div>
                </div>
                <Button variant="outline" size="sm" disabled={openingHistoryId === item.id} onClick={() => openHistory(item.id)}>{openingHistoryId === item.id ? "Opening..." : "Open"}</Button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Account Manager Modal */}
      <AccountManager
        isOpen={isAccountManagerOpen}
        onClose={() => setIsAccountManagerOpen(false)}
        accounts={accounts}
        onRefreshAccounts={refreshAccounts}
      />

      {/* Direct Publishing & Distribution Modal */}
      {activePublish && (
        <PublishModal
          isOpen={true}
          onClose={() => setActivePublish(null)}
          outputType={activePublish.outputType}
          initialData={activePublish.data}
          accounts={accounts}
          onOpenAccountManager={() => {
            setActivePublish(null);
            setIsAccountManagerOpen(true);
          }}
        />
      )}
    </main>
  );
}
