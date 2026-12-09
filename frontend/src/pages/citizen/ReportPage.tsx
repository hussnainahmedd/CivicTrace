import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { motion, type Variants } from 'framer-motion';
import { useAuth } from '../../store/AuthContext';
import {
  createComplaint,
  uploadComplaintPhoto,
} from '../../services/complaints';
import {
  CATEGORY_LABELS,
  CATEGORY_TO_DEPARTMENT,
  DEPARTMENTS,
} from '../../types/complaint';
import {
  validateComplaintDescription,
  validateComplaintTitle,
} from '../../utils/validators';
import Brand from '../../components/common/Brand';
import PageLoading from '../../components/common/PageLoading';
/*
  The pin-picker map is lazy: MapLibre is the heaviest dependency
  in the app, and the form must paint before the map library
  arrives — the picker slot holds its space with a static
  placeholder meanwhile.
*/
const PinPickerMap = lazy(() => import('../../components/map/PinPickerMap'));
import type { Pin } from '../../components/map/PinPickerMap';

/*
  File a Complaint — the citizen reporting form (built 2026-11-16,
  decisions locked by the owner the same day). One focused column:
  photo, what happened, where (a pin on the real Islamabad map),
  category with its department shown openly, then review + submit.
  Submit writes one row to public.complaints with status
  `submitted` and lands on the new complaint's tracking page,
  where the AI suggestion card (Phase B, built 2026-11-17) reads
  the photo and suggests a category. Validation mirrors migration
  002 exactly, in real time, with regex-era form discipline.
*/

const riseVariants: Variants = {
  hidden: { opacity: 0, y: 24 },
  show: {
    opacity: 1,
    y: 0,
    transition: { type: 'spring', stiffness: 180, damping: 24 },
  },
};

const staggerVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08, delayChildren: 0.05 } },
};

const MAX_PHOTO_BYTES = 10 * 1024 * 1024;

const STEPS = [
  { n: '1', title: 'Pin it', text: 'Drop a pin on the real Islamabad map.' },
  { n: '2', title: 'Describe it', text: 'A photo and a few honest lines.' },
  { n: '3', title: 'Track it', text: 'It joins your timeline, in the open.' },
] as const;

const inputClass =
  'w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/70 outline-none transition-colors focus:border-brand focus:ring-2 focus:ring-brand/25';

export default function ReportPage() {
  const { user, loading, demoMode } = useAuth();
  const navigate = useNavigate();

  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [titleTouched, setTitleTouched] = useState(false);
  const [description, setDescription] = useState('');

  const [pin, setPin] = useState<Pin | null>(null);
  const [areaLabel, setAreaLabel] = useState('');
  const areaEditedRef = useRef(false);

  const [category, setCategory] = useState('road_damage');
  const [department, setDepartment] = useState(
    CATEGORY_TO_DEPARTMENT.road_damage,
  );

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const titleError = useMemo(() => validateComplaintTitle(title), [title]);
  const descriptionError = useMemo(
    () => validateComplaintDescription(description),
    [description],
  );
  const canSubmit =
    !titleError && !descriptionError && pin !== null && !submitting && !demoMode;

  // Best-effort area pre-fill from the pin (OpenStreetMap reverse
  // geocoding). Silent on failure — the field stays editable either
  // way, and a citizen who typed their own label is never overridden.
  useEffect(() => {
    if (!pin || areaEditedRef.current) return;
    const timer = window.setTimeout(() => {
      void (async () => {
        try {
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${pin.lat}&lon=${pin.lng}&zoom=16`,
          );
          if (!response.ok) return;
          const data = (await response.json()) as {
            address?: Record<string, string>;
          };
          const address = data.address ?? {};
          const label =
            address.suburb ??
            address.neighbourhood ??
            address.quarter ??
            address.city_district ??
            address.road;
          if (label && !areaEditedRef.current) setAreaLabel(label);
        } catch {
          // No label — the citizen can type the area themselves.
        }
      })();
    }, 700);
    return () => window.clearTimeout(timer);
  }, [pin]);

  // The session is still restoring — the branded loading shell
  // paints at once instead of a bare line on a white page.
  if (loading) return <PageLoading />;

  if (!user) return <Navigate to="/login" replace />;

  function handlePhotoChange(file: File | null) {
    setPhotoError(null);
    setSubmitError(null);
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    if (!file) {
      setPhotoFile(null);
      setPhotoPreview(null);
      return;
    }
    if (!file.type.startsWith('image/')) {
      setPhotoError('That file is not a photo. Choose an image instead.');
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      setPhotoError('That photo is over 10 MB. A smaller one will upload faster.');
      return;
    }
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  }

  function handleCategoryChange(next: string) {
    setCategory(next);
    setDepartment(CATEGORY_TO_DEPARTMENT[next] ?? department);
  }

  async function handleSubmit() {
    if (!user || !pin) return;
    setSubmitting(true);
    setSubmitError(null);

    let photoPath: string | null = null;
    if (photoFile) {
      const upload = await uploadComplaintPhoto(user.id, photoFile);
      if (!upload.path) {
        setSubmitting(false);
        setSubmitError(
          'Your photo could not be uploaded — photo storage may not be switched on yet. Remove the photo and submit without it, or try again in a moment.',
        );
        return;
      }
      photoPath = upload.path;
    }

    const result = await createComplaint(user.id, {
      title: title.trim(),
      description: description.trim() ? description.trim() : null,
      category,
      department,
      latitude: pin.lat,
      longitude: pin.lng,
      areaLabel: areaLabel.trim() ? areaLabel.trim() : null,
      photoPath,
    });

    setSubmitting(false);
    if (!result.complaint) {
      setSubmitError(
        `Your report could not be saved: ${result.error ?? 'unknown error'}. Nothing was filed — please try again.`,
      );
      return;
    }
    navigate(`/complaints/${result.complaint.id}`, { replace: true });
  }

  const disabledReason = demoMode
    ? 'Demo mode is on (no Supabase keys), so reports cannot be saved yet.'
    : titleError
      ? titleError
      : !pin
        ? 'Drop a pin on the map so the department can find the problem.'
        : null;

  return (
    <div className="min-h-screen bg-paper">
      <header className="sticky top-0 z-40 border-b border-line/70 bg-paper/85 backdrop-blur-md">
        <div className="mx-auto flex h-[68px] w-full max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
          <Link to="/" aria-label="CivicTrace home">
            <Brand />
          </Link>
          <Link
            to="/dashboard"
            className="rounded-lg border border-line bg-white px-3 py-1.5 text-sm font-medium text-ink transition-all hover:border-muted/50 active:scale-[0.97]"
          >
            ← Your dashboard
          </Link>
        </div>
      </header>

      <motion.main
        variants={staggerVariants}
        initial="hidden"
        animate="show"
        className="mx-auto w-full max-w-2xl px-5 py-9 sm:px-8 lg:py-11"
      >
        <motion.div variants={riseVariants}>
          <p className="eyebrow text-brand">File a complaint</p>
          <h1 className="mt-2 text-balance text-4xl font-extrabold tracking-tight text-ink">
            Report it where it{' '}
            <span className="font-display font-medium italic text-brand">
              happened.
            </span>
          </h1>
          <p className="mt-2 max-w-lg text-base leading-relaxed text-muted">
            A photo, a pin and a few honest lines — the department sees
            it, and you track every step in the open.
          </p>
        </motion.div>

        <motion.div
          variants={riseVariants}
          className="mt-6 grid grid-cols-3 gap-3"
        >
          {STEPS.map((step) => (
            <div
              key={step.n}
              className="rounded-2xl border border-line bg-white p-3.5"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-tint text-[11px] font-extrabold text-brand-dark">
                {step.n}
              </span>
              <p className="mt-2 text-xs font-extrabold text-ink">
                {step.title}
              </p>
              <p className="mt-0.5 text-[11px] leading-snug text-muted">
                {step.text}
              </p>
            </div>
          ))}
        </motion.div>

        {demoMode && (
          <motion.p
            variants={riseVariants}
            className="mt-6 rounded-2xl border border-[#e8d5ae] bg-[#fbf3df] px-4 py-3 text-sm leading-relaxed text-status-amber"
          >
            Demo mode is on — sign-in is simulated and reports cannot
            be saved. Connect Supabase to file real complaints.
          </motion.p>
        )}

        {/* 1 · Photo */}
        <motion.section
          variants={riseVariants}
          aria-label="Photo"
          className="mt-6 rounded-2xl border border-line bg-white p-5 shadow-[0_18px_38px_-26px_rgb(23_43_58/0.35)] sm:p-6"
        >
          <h2 className="text-base font-extrabold tracking-tight text-ink">
            1 · Photo <span className="font-semibold text-muted">(optional)</span>
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-muted">
            A photo is the strongest evidence a report can carry — it
            is what the department checks first.
          </p>

          {photoPreview ? (
            <div className="mt-4">
              <img
                src={photoPreview}
                alt="Your report photo"
                className="h-56 w-full rounded-xl object-cover"
              />
              <div className="mt-3 flex gap-2">
                <label className="cursor-pointer rounded-lg border border-line px-3.5 py-2 text-sm font-semibold text-ink transition-all hover:border-muted/50 active:scale-[0.97]">
                  Replace
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) =>
                      handlePhotoChange(e.target.files?.[0] ?? null)
                    }
                  />
                </label>
                <button
                  type="button"
                  onClick={() => handlePhotoChange(null)}
                  className="rounded-lg border border-line px-3.5 py-2 text-sm font-semibold text-status-red transition-all hover:border-status-red/40 active:scale-[0.97]"
                >
                  Remove
                </button>
              </div>
            </div>
          ) : (
            <label className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-line bg-paper/60 px-4 py-9 text-center transition-colors hover:border-brand/50">
              <span className="text-2xl" aria-hidden>
                📷
              </span>
              <span className="mt-2 text-sm font-bold text-ink">
                Add a photo of the problem
              </span>
              <span className="mt-1 text-xs text-muted">
                Take one now or choose from your gallery · up to 10 MB
              </span>
              <input
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={(e) =>
                  handlePhotoChange(e.target.files?.[0] ?? null)
                }
              />
            </label>
          )}
          {photoError && (
            <p className="mt-3 text-sm font-medium text-status-red">
              {photoError}
            </p>
          )}
        </motion.section>

        {/* 2 · What happened */}
        <motion.section
          variants={riseVariants}
          aria-label="What happened"
          className="mt-6 rounded-2xl border border-line bg-white p-5 shadow-[0_18px_38px_-26px_rgb(23_43_58/0.35)] sm:p-6"
        >
          <h2 className="text-base font-extrabold tracking-tight text-ink">
            2 · What happened
          </h2>

          <label className="mt-4 block">
            <span className="flex items-baseline justify-between text-sm font-semibold text-ink">
              Title
              <span className="text-xs font-medium text-muted">
                {title.trim().length}/120
              </span>
            </span>
            <input
              type="text"
              value={title}
              maxLength={120}
              onChange={(e) => setTitle(e.target.value)}
              onBlur={() => setTitleTouched(true)}
              placeholder="e.g. Pothole in the middle of the road"
              className={`${inputClass} mt-1.5`}
            />
            {titleTouched && titleError && (
              <span className="mt-1.5 block text-xs font-medium text-status-red">
                {titleError}
              </span>
            )}
          </label>

          <label className="mt-4 block">
            <span className="flex items-baseline justify-between text-sm font-semibold text-ink">
              Description{' '}
              <span className="font-medium text-muted">(optional)</span>
              <span className="text-xs font-medium text-muted">
                {description.length}/2000
              </span>
            </span>
            <textarea
              value={description}
              maxLength={2000}
              rows={4}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What is broken, since when, and who does it affect?"
              className={`${inputClass} mt-1.5 resize-y`}
            />
            {descriptionError && (
              <span className="mt-1.5 block text-xs font-medium text-status-red">
                {descriptionError}
              </span>
            )}
          </label>
        </motion.section>

        {/* 3 · Where */}
        <motion.section
          variants={riseVariants}
          aria-label="Where"
          className="mt-6 rounded-2xl border border-line bg-white p-5 shadow-[0_18px_38px_-26px_rgb(23_43_58/0.35)] sm:p-6"
        >
          <h2 className="text-base font-extrabold tracking-tight text-ink">
            3 · Where it is
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-muted">
            The pin is how the department finds it — put it on the
            exact spot.
          </p>
          <div className="mt-4">
            <Suspense
              fallback={
                <div
                  aria-hidden
                  className="relative h-80 w-full overflow-hidden rounded-2xl border border-line bg-navy"
                >
                  <div
                    className="absolute inset-0 opacity-40"
                    style={{
                      backgroundImage:
                        'linear-gradient(#ffffff14 1px, transparent 1px), linear-gradient(90deg, #ffffff14 1px, transparent 1px)',
                      backgroundSize: '36px 36px',
                    }}
                  />
                  <div className="pointer-events-none absolute bottom-3 left-3 rounded-full bg-ink/85 px-3 py-1.5 text-[11px] font-semibold tracking-wide text-white/90">
                    Live map · Islamabad
                  </div>
                </div>
              }
            >
              <PinPickerMap value={pin} onChange={setPin} />
            </Suspense>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="text-sm font-semibold text-ink">
                Area / sector
              </span>
              <input
                type="text"
                value={areaLabel}
                maxLength={120}
                onChange={(e) => {
                  areaEditedRef.current = true;
                  setAreaLabel(e.target.value);
                }}
                placeholder="e.g. F-7/2, near Jinnah Super"
                className={`${inputClass} mt-1.5`}
              />
            </label>
            <div>
              <span className="text-sm font-semibold text-ink">Pin</span>
              <p className="mt-1.5 rounded-xl bg-paper px-3.5 py-2.5 text-sm text-muted">
                {pin
                  ? `${pin.lat.toFixed(5)}, ${pin.lng.toFixed(5)}`
                  : 'No pin dropped yet'}
              </p>
            </div>
          </div>
        </motion.section>

        {/* 4 · Category + department */}
        <motion.section
          variants={riseVariants}
          aria-label="Category and department"
          className="mt-6 rounded-2xl border border-line bg-white p-5 shadow-[0_18px_38px_-26px_rgb(23_43_58/0.35)] sm:p-6"
        >
          <h2 className="text-base font-extrabold tracking-tight text-ink">
            4 · Who handles it
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="text-sm font-semibold text-ink">Category</span>
              <select
                value={category}
                onChange={(e) => handleCategoryChange(e.target.value)}
                className={`${inputClass} mt-1.5`}
              >
                {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-sm font-semibold text-ink">
                Department
              </span>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className={`${inputClass} mt-1.5`}
              >
                {DEPARTMENTS.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-muted">
            The department follows your category — change it if you
            know better. Department names are proposed for this
            demonstration platform, not official bodies.
          </p>
        </motion.section>

        {/* 5 · Review + submit */}
        <motion.section
          variants={riseVariants}
          aria-label="Review and submit"
          className="mt-6 rounded-2xl border border-line bg-white p-5 shadow-[0_18px_38px_-26px_rgb(23_43_58/0.35)] sm:p-6"
        >
          <h2 className="text-base font-extrabold tracking-tight text-ink">
            5 · Review & submit
          </h2>
          <dl className="mt-4 space-y-2.5 text-sm">
            <div className="flex gap-3">
              <dt className="w-24 shrink-0 font-semibold text-muted">Title</dt>
              <dd className="font-medium text-ink">
                {title.trim() || '—'}
              </dd>
            </div>
            <div className="flex gap-3">
              <dt className="w-24 shrink-0 font-semibold text-muted">
                Category
              </dt>
              <dd className="font-medium text-ink">
                {CATEGORY_LABELS[category]}
              </dd>
            </div>
            <div className="flex gap-3">
              <dt className="w-24 shrink-0 font-semibold text-muted">
                Department
              </dt>
              <dd className="font-medium text-ink">{department}</dd>
            </div>
            <div className="flex gap-3">
              <dt className="w-24 shrink-0 font-semibold text-muted">Where</dt>
              <dd className="font-medium text-ink">
                {pin
                  ? `${areaLabel.trim() || 'Pinned location'} · ${pin.lat.toFixed(4)}, ${pin.lng.toFixed(4)}`
                  : 'No pin yet'}
              </dd>
            </div>
            <div className="flex gap-3">
              <dt className="w-24 shrink-0 font-semibold text-muted">Photo</dt>
              <dd className="font-medium text-ink">
                {photoFile ? photoFile.name : 'None added'}
              </dd>
            </div>
          </dl>

          {submitError && (
            <p className="mt-4 rounded-xl bg-[#f7e3e2] px-4 py-3 text-sm font-medium leading-relaxed text-status-red">
              {submitError}
            </p>
          )}

          <button
            type="button"
            disabled={!canSubmit}
            onClick={() => void handleSubmit()}
            className="mt-5 w-full rounded-xl bg-brand px-5 py-3.5 text-sm font-bold text-white shadow-[0_14px_28px_-12px_rgb(8_126_120/0.7)] transition-all hover:bg-brand-dark active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-none"
          >
            {submitting ? 'Filing your report…' : 'Submit report'}
          </button>
          {!canSubmit && disabledReason && (
            <p className="mt-2.5 text-center text-xs font-medium text-muted">
              {disabledReason}
            </p>
          )}
        </motion.section>

        <motion.p
          variants={riseVariants}
          className="mt-8 text-center text-xs text-muted"
        >
          CivicTrace · Demonstration platform — your report and its
          timeline are real, the departments are proposed.
        </motion.p>
      </motion.main>
    </div>
  );
}
