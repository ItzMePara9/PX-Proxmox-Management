import { useCallback, useEffect, useState } from "react";
import { Upload, Loader2 } from "lucide-react";
import { useApp } from "../../context/AppContext";
import { api } from "../../lib/api";
import { readFileAsDataUrl, safeImageUrl } from "../../lib/format";
import {
  Button,
  Field,
  Input,
  PageHeader,
  SectionBand,
  Select,
  Skeleton,
  Textarea,
} from "../../components/ui/Primitives";

export function AdminSettingsPage() {
  const { setSettings, toast } = useApp();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [siteName, setSiteName] = useState("");
  const [siteDescription, setSiteDescription] = useState("");
  const [seoDescription, setSeoDescription] = useState("");
  const [siteIcon, setSiteIcon] = useState("");
  const [siteFavicon, setSiteFavicon] = useState("/favicon.svg");
  const [ogImage, setOgImage] = useState("");
  const [allowRegistration, setAllowRegistration] = useState(false);
  const [bgType, setBgType] = useState<"none" | "image" | "video">("none");
  const [bgUrl, setBgUrl] = useState("");
  const [bgOpacity, setBgOpacity] = useState("55");
  const [bgBlur, setBgBlur] = useState("0");

  const load = useCallback(async () => {
    try {
      const res = await api.get<{ settings: Record<string, string> }>("/api/admin/settings");
      const s = res.settings || {};
      setSiteName(s.site_name || "");
      setSiteDescription(s.site_description || "");
      setSeoDescription(s.seo_description || "");
      setSiteIcon(s.site_icon || "");
      setSiteFavicon(s.site_favicon || "/favicon.svg");
      setOgImage(s.og_image || "");
      setAllowRegistration(s.allow_registration === "1" || s.allow_registration === "true");
      setBgType((s.site_bg_type as "none" | "image" | "video") || "none");
      setBgUrl(s.site_bg_url || "");
      setBgOpacity(String(s.site_bg_opacity ?? "55"));
      setBgBlur(String(s.site_bg_blur ?? "0"));
    } catch (err: any) {
      toast("Failed to load preferences", { description: err?.message, tone: "error" });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  // Live full-panel preview when adjusting background video/image controls
  const previewBackdrop = (next: {
    site_bg_type?: "none" | "image" | "video";
    site_bg_url?: string;
    site_bg_opacity?: string;
    site_bg_blur?: string;
  }) => {
    setSettings((prev) => ({
      ...prev,
      ...next,
    }));
  };

  const handleUpload = async (type: "icon" | "favicon" | "og_image", file?: File) => {
    if (!file) return;
    try {
      const dataUrl = await readFileAsDataUrl(file);
      const res = await api.post<{ url: string }>("/api/admin/settings/upload", {
        type,
        data: dataUrl,
        filename: file.name,
      });
      if (type === "icon") setSiteIcon(res.url);
      if (type === "favicon") setSiteFavicon(res.url);
      if (type === "og_image") setOgImage(res.url);
      toast(`${type} uploaded`, { tone: "ok" });
    } catch (err: any) {
      toast("Upload failed", { description: err?.message, tone: "error" });
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.patch<{ settings: Record<string, string> }>("/api/admin/settings", {
        site_name: siteName.trim(),
        site_description: siteDescription.trim(),
        seo_description: seoDescription.trim(),
        site_icon: siteIcon.trim(),
        site_favicon: siteFavicon.trim(),
        og_image: ogImage.trim(),
        allow_registration: allowRegistration,
        site_bg_type: bgType,
        site_bg_url: bgUrl.trim(),
        site_bg_opacity: bgOpacity,
        site_bg_blur: bgBlur,
      });
      if (res.settings) setSettings(res.settings);
      toast("Preferences saved", { tone: "ok" });
    } catch (err: any) {
      toast("Save failed", { description: err?.message, tone: "error" });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  return (
    <div className="flex flex-col flex-1">
      <PageHeader
        meta={
          <>
            <span>Governance</span>
            <span aria-hidden="true">·</span>
            <span>Preferences</span>
          </>
        }
        title="Preferences"
        subtitle="Brand identity, access policies, metadata, and full-panel background video or wallpaper."
      />

      <form
        onSubmit={handleSave}
        className="grid grid-cols-1 lg:grid-cols-[1fr_300px] divide-y lg:divide-y-0 lg:divide-x divide-[var(--rule)] flex-1"
      >
        <div className="divide-y divide-[var(--rule)]">
          <SectionBand
            index="01"
            title="Full-panel background media"
            meta="covers navigation, panels, and sign-in"
            className="border-b-0"
          >
            <div className="p-5 lg:p-6 space-y-5">
              <div className="grid sm:grid-cols-3 gap-4">
                <Field label="Backdrop mode">
                  <Select
                    value={bgType}
                    onChange={(e) => {
                      const val = e.target.value as "none" | "image" | "video";
                      setBgType(val);
                      previewBackdrop({ site_bg_type: val });
                    }}
                  >
                    <option value="none">None (solid surface)</option>
                    <option value="image">Image wallpaper</option>
                    <option value="video">Looping video (MP4 / WebM)</option>
                  </Select>
                </Field>
                <Field label={`Opacity · ${bgOpacity}%`}>
                  <input
                    type="range"
                    min={10}
                    max={100}
                    value={bgOpacity}
                    onChange={(e) => {
                      setBgOpacity(e.target.value);
                      previewBackdrop({ site_bg_opacity: e.target.value });
                    }}
                    className="w-full h-9 accent-[var(--signal)] cursor-pointer"
                  />
                </Field>
                <Field label={`Soft blur · ${bgBlur}px`}>
                  <input
                    type="range"
                    min={0}
                    max={25}
                    value={bgBlur}
                    onChange={(e) => {
                      setBgBlur(e.target.value);
                      previewBackdrop({ site_bg_blur: e.target.value });
                    }}
                    className="w-full h-9 accent-[var(--signal)] cursor-pointer"
                  />
                </Field>
              </div>
              {bgType !== "none" && (
                <Field
                  label={bgType === "video" ? "Video URL (MP4 / WebM)" : "Wallpaper image URL"}
                  hint="Renders behind the entire panel with automatic frosted-glass surfaces for legibility."
                >
                  <Input
                    className="font-mono text-xs"
                    value={bgUrl}
                    onChange={(e) => {
                      setBgUrl(e.target.value);
                      previewBackdrop({ site_bg_url: e.target.value.trim(), site_bg_type: bgType });
                    }}
                    placeholder={
                      bgType === "video"
                        ? "https://example.com/backdrop-loop.mp4"
                        : "https://example.com/wallpaper.jpg"
                    }
                  />
                </Field>
              )}
            </div>
          </SectionBand>

          <SectionBand
            index="02"
            title="Identity & assets"
            className="border-b-0"
          >
            <div className="p-5 lg:p-6 space-y-5">
              <div className="grid sm:grid-cols-2 gap-4">
                <Field label="Platform name">
                  <Input value={siteName} onChange={(e) => setSiteName(e.target.value)} />
                </Field>
                <Field label="Short tagline">
                  <Input value={siteDescription} onChange={(e) => setSiteDescription(e.target.value)} />
                </Field>
              </div>

              <div className="grid sm:grid-cols-2 gap-6 pt-3 border-t border-[var(--rule)] min-w-0">
                <div className="flex items-start gap-3 min-w-0">
                  {safeImageUrl(siteIcon, "") ? (
                    <img
                      src={safeImageUrl(siteIcon, "")}
                      alt="Logo preview"
                      referrerPolicy="no-referrer"
                      className="w-12 h-12 rounded-lg object-cover border border-[var(--rule-strong)] bg-[var(--sheet-alt)] shrink-0"
                    />
                  ) : (
                    <span className="w-12 h-12 rounded-lg border border-[var(--rule-strong)] bg-[var(--sheet-alt)] text-[var(--ink)] inline-flex items-center justify-center font-bold shrink-0">
                      PX
                    </span>
                  )}
                  <div className="flex-1 min-w-0 space-y-2">
                    <Field label="Logo path / URL">
                      <Input className="font-mono text-xs" value={siteIcon} onChange={(e) => setSiteIcon(e.target.value)} />
                    </Field>
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="cursor-pointer">
                        <input type="file" accept="image/*" className="sr-only" onChange={(e) => handleUpload("icon", e.target.files?.[0])} />
                        <span className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-lg text-[11px] font-medium border border-[var(--rule-strong)] bg-[var(--sheet-alt)] hover:bg-[var(--sheet-hover)]">
                          <Upload className="w-3 h-3" /> Upload
                        </span>
                      </label>
                      <button
                        type="button"
                        onClick={() => setSiteIcon("")}
                        className="text-[11px] font-medium text-[var(--signal-ink)] hover:underline cursor-pointer"
                      >
                        Reset default
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-3 min-w-0">
                  <img
                    src={safeImageUrl(siteFavicon, "/favicon.svg")}
                    alt="Favicon preview"
                    referrerPolicy="no-referrer"
                    className="w-12 h-12 rounded-lg object-contain p-1.5 border border-[var(--rule-strong)] bg-[var(--sheet-alt)] shrink-0"
                  />
                  <div className="flex-1 min-w-0 space-y-2">
                    <Field label="Favicon path / URL">
                      <Input className="font-mono text-xs" value={siteFavicon} onChange={(e) => setSiteFavicon(e.target.value)} />
                    </Field>
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="cursor-pointer">
                        <input type="file" accept="image/*,.ico" className="sr-only" onChange={(e) => handleUpload("favicon", e.target.files?.[0])} />
                        <span className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-lg text-[11px] font-medium border border-[var(--rule-strong)] bg-[var(--sheet-alt)] hover:bg-[var(--sheet-hover)]">
                          <Upload className="w-3 h-3" /> Upload
                        </span>
                      </label>
                      <button
                        type="button"
                        onClick={() => setSiteFavicon("/favicon.svg")}
                        className="text-[11px] font-medium text-[var(--signal-ink)] hover:underline cursor-pointer"
                      >
                        Reset default
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </SectionBand>

          <SectionBand index="03" title="Access policy & SEO" className="border-b-0">
            <div className="p-5 lg:p-6 space-y-4">
              <label className="flex items-start justify-between gap-4 py-2 border-b border-[var(--rule)] cursor-pointer">
                <div>
                  <div className="text-xs font-semibold text-[var(--ink)]">Allow public registration</div>
                  <div className="text-[11.5px] text-[var(--ink-muted)] mt-0.5">
                    When enabled, visitors can create standard operator accounts from /register.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={allowRegistration}
                  onChange={(e) => setAllowRegistration(e.target.checked)}
                  className="w-4 h-4 mt-0.5 accent-[var(--signal)]"
                />
              </label>
              <Field label="SEO meta description">
                <Textarea rows={2} value={seoDescription} onChange={(e) => setSeoDescription(e.target.value)} />
              </Field>
              <Field label="OpenGraph preview image URL">
                <Input className="font-mono text-xs" value={ogImage} onChange={(e) => setOgImage(e.target.value)} />
              </Field>
            </div>
          </SectionBand>
        </div>

        <aside className="px-surface-alt flex flex-col justify-between">
          <div>
            <div className="px-5 h-12 flex items-center border-b border-[var(--rule)] text-xs font-semibold text-[var(--ink-muted)]">
              Summary
            </div>
            <dl className="divide-y divide-[var(--rule)] text-xs">
              <div className="px-5 py-3">
                <dt className="text-[var(--ink-muted)]">Backdrop mode</dt>
                <dd className="font-medium text-[var(--ink)] mt-0.5 capitalize">
                  {bgType === "none" ? "Solid surface" : `Full-panel ${bgType}`}
                </dd>
              </div>
              <div className="px-5 py-3">
                <dt className="text-[var(--ink-muted)]">Opacity / blur</dt>
                <dd className="font-mono text-[var(--ink)] mt-0.5">
                  {bgOpacity}% · {bgBlur}px
                </dd>
              </div>
              <div className="px-5 py-3">
                <dt className="text-[var(--ink-muted)]">Public signup</dt>
                <dd className={allowRegistration ? "text-[var(--ok)] font-medium mt-0.5" : "text-[var(--ink-muted)] mt-0.5"}>
                  {allowRegistration ? "Enabled" : "Disabled"}
                </dd>
              </div>
            </dl>
          </div>
          <div className="p-5 border-t border-[var(--rule)]">
            <Button type="submit" variant="primary" size="md" className="w-full" disabled={saving}>
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Save preferences</span>
            </Button>
          </div>
        </aside>
      </form>
    </div>
  );
}
