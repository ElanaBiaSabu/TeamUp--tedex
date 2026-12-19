import { ArrowRight, Check, ChevronDown, Cloud, LogIn, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../components/AuthContext';
import { EventLogo, PostNeedMark } from '../components/BrandVisuals';
import { FreeSlotGrid } from '../components/FreeSlotGrid';
import { EVENT_TAGS, SKILL_CATALOG } from '../data/sampleData';
import { getFriendlyFirebaseError } from '../lib/firebase';
import { createCloudTeam } from '../services/firestoreService';
import type { EventTag, PageId, ProjectNeed, SlotKey } from '../types';

interface PostNeedPageProps {
  needs: ProjectNeed[];
  activeNeedId: string;
  onSelectActiveNeed: (needId: string) => void;
  onCreateNeed: (need: ProjectNeed) => void;
  onUpdateNeed: (need: ProjectNeed) => void;
  onDeleteNeed: (needId: string) => void;
  onOpenAuth: (mode?: 'login' | 'register') => void;
  onNavigate: (page: PageId) => void;
}

export function PostNeedPage({
  needs,
  activeNeedId,
  onSelectActiveNeed,
  onCreateNeed,
  onUpdateNeed,
  onDeleteNeed,
  onOpenAuth,
  onNavigate,
}: PostNeedPageProps) {
  const { user, cloudProfile, isVerified } = useAuth();
  const [editingNeedId, setEditingNeedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [projectName, setProjectName] = useState('');
  const [eventTag, setEventTag] = useState<EventTag>('SIH');
  const [customEventName, setCustomEventName] = useState('');
  const [skillsNeeded, setSkillsNeeded] = useState<string[]>([
    'React',
    'Node',
    'Figma',
  ]);
  const [customSkill, setCustomSkill] = useState('');
  const [teamSize, setTeamSize] = useState<number>(4);
  const [preferredSlots, setPreferredSlots] = useState<SlotKey[]>([
    'Mon-Evening',
    'Wed-Evening',
    'Sat-Morning',
  ]);
  const [beginnerFriendly, setBeginnerFriendly] = useState<boolean>(true);
  const [publishToCloud, setPublishToCloud] = useState<boolean>(true);
  const [publishing, setPublishing] = useState<boolean>(false);
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [createdBanner, setCreatedBanner] = useState<string | null>(null);
  const [createdInCloud, setCreatedInCloud] = useState<boolean>(false);
  const [showSlotGrid, setShowSlotGrid] = useState(false);

  const availableSkills = Array.from(
    new Set([...SKILL_CATALOG, ...skillsNeeded])
  );

  const toggleSkillNeeded = (skill: string) => {
    const exists = skillsNeeded.some(
      (s) => s.toLowerCase() === skill.toLowerCase()
    );
    if (exists) {
      setSkillsNeeded(
        skillsNeeded.filter((s) => s.toLowerCase() !== skill.toLowerCase())
      );
    } else {
      setSkillsNeeded([...skillsNeeded, skill]);
    }
  };

  const handleAddCustomSkill = () => {
    const trimmed = customSkill.trim();
    if (!trimmed) return;
    if (
      !skillsNeeded.some((s) => s.toLowerCase() === trimmed.toLowerCase())
    ) {
      setSkillsNeeded([...skillsNeeded, trimmed]);
    }
    setCustomSkill('');
  };

  const resetForm = () => {
    setEditingNeedId(null);
    setProjectName('');
    setEventTag('SIH');
    setSkillsNeeded(['React', 'Node', 'Figma']);
    setCustomSkill('');
    setTeamSize(4);
    setPreferredSlots(['Mon-Evening', 'Wed-Evening', 'Sat-Morning']);
    setBeginnerFriendly(true);
    setDescription('');
    setError(null);
  };

  const handleStartEdit = (need: ProjectNeed) => {
    setEditingNeedId(need.id);
    setProjectName(need.projectName);
    setEventTag(need.eventTag);
    setSkillsNeeded(need.skillsNeeded);
    setTeamSize(need.teamSize);
    setPreferredSlots(need.preferredSlots);
    setBeginnerFriendly(need.beginnerFriendly);
    setDescription(need.description);
    setError(null);
    setCreatedBanner(null);
    setShowSlotGrid(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectName.trim()) {
      setError('Please enter a team or project name.');
      return;
    }
    if (skillsNeeded.length === 0) {
      setError('Please select at least one skill needed for this team.');
      return;
    }

    setError(null);
    setCreatedInCloud(false);
    const trimmedName = projectName.trim();
    const resolvedEventName = customEventName.trim() || eventTag;
    const resolvedDesc =
      description.trim() ||
      `${resolvedEventName} team looking for ${skillsNeeded.join(', ')}.`;

    if (editingNeedId) {
      const existing = needs.find((n) => n.id === editingNeedId);
      if (existing) {
        onUpdateNeed({
          ...existing,
          projectName: trimmedName,
          eventTag,
          skillsNeeded,
          teamSize,
          preferredSlots,
          beginnerFriendly,
          description: resolvedDesc,
        });
        onSelectActiveNeed(existing.id);
        setCreatedBanner(`Updated "${trimmedName}" and refreshed match scores.`);
      }
      resetForm();
      return;
    }

    const canPublish = Boolean(publishToCloud && user && isVerified && cloudProfile);
    if (canPublish && cloudProfile) {
      setPublishing(true);
      try {
        await createCloudTeam({
          leader: cloudProfile,
          teamName: trimmedName,
          eventName: resolvedEventName,
          description: resolvedDesc,
          requiredSkills: skillsNeeded,
          maxSize: teamSize,
        });
        setCreatedInCloud(true);
      } catch (err) {
        setError(getFriendlyFirebaseError(err));
        setPublishing(false);
        return;
      } finally {
        setPublishing(false);
      }
    }

    const newNeed: ProjectNeed = {
      id: `need-${Date.now()}`,
      projectName: trimmedName,
      eventTag,
      skillsNeeded,
      teamSize,
      preferredSlots,
      beginnerFriendly,
      description: resolvedDesc,
      createdAt: new Date().toISOString(),
    };

    onCreateNeed(newNeed);
    setCreatedBanner(
      canPublish
        ? `Published "${newNeed.projectName}" to Cloud Firestore! Other students can now find it and request to join.`
        : `Posted "${newNeed.projectName}" and set it as the active need.`
    );
    setProjectName('');
    setCustomEventName('');
    setDescription('');
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="glass-elevated flex items-start gap-4 rounded-[8px] p-6">
        <PostNeedMark className="hidden h-14 w-14 shrink-0 sm:block" />
        <div className="space-y-1.5">
          <h1 className="font-serif text-3xl font-bold text-[#2A1A1F] dark:text-[#F2E9EC]">
            Post a project need
          </h1>
          <p className="text-base text-[#473138] dark:text-[#D4C3C9]">
            Define the skills, team size, and meeting times your project requires.
            TeamUp scores all sample student profiles against this need.
          </p>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="glass-elevated rounded-[8px] border-[#8E2C4A] px-4 py-3 text-sm font-medium text-[#8E2C4A] dark:text-[#F2C2D4]"
        >
          {error}
        </div>
      )}

      {createdBanner && (
        <div
          role="status"
          aria-live="polite"
          className="glass-elevated flex flex-wrap items-center justify-between gap-3 rounded-[8px] px-4 py-3 text-sm font-medium text-[#2A1A1F] dark:text-[#F2E9EC]"
        >
          <div className="flex items-center gap-2">
            <Check
              className="h-4 w-4 text-[#8E2C4A] dark:text-[#E49CB8]"
              aria-hidden="true"
            />
            <span>{createdBanner}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {createdInCloud && (
              <button
                type="button"
                onClick={() => onNavigate('find-teams')}
                className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#8E2C4A] px-3.5 py-1.5 text-sm font-semibold text-white hover:bg-[#702038]"
              >
                <span>Open Find a Team</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate(createdInCloud ? 'my-teams' : 'matches')}
              className={`inline-flex items-center gap-1.5 rounded-[6px] px-3.5 py-1.5 text-sm font-semibold ${
                createdInCloud
                  ? 'glass-input text-[#2A1A1F] dark:text-[#F2E9EC]'
                  : 'bg-[#8E2C4A] text-white hover:bg-[#702038]'
              }`}
            >
              <span>{createdInCloud ? 'Leader Dashboard' : 'View ranked matches'}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <section className="glass rounded-[8px] p-6 space-y-5">
          <h2 className="border-b border-[var(--glass-border)] pb-3 font-serif text-xl font-bold text-[#2A1A1F] dark:text-[#F2E9EC]">
            Basics
          </h2>

          <div className="space-y-5">
            <div className="space-y-1.5">
              <label
                htmlFor="need-project-name"
                className="block text-sm font-medium text-[#2A1A1F] dark:text-[#F2E9EC]"
              >
                Project name
              </label>
              <input
                id="need-project-name"
                type="text"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                placeholder="e.g. Hostel Mess Waste Estimator"
                className="glass-input w-full rounded-[6px] px-3.5 py-2.5 text-base text-[#2A1A1F] placeholder:text-[#6B5058] dark:text-[#F2E9EC] dark:placeholder:text-[#A9959C]"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="need-event-tag"
                className="block text-sm font-medium text-[#2A1A1F] dark:text-[#F2E9EC]"
              >
                Event tag
              </label>
              <select
                id="need-event-tag"
                value={eventTag}
                onChange={(e) => setEventTag(e.target.value as EventTag)}
                className="glass-input w-full rounded-[6px] px-3.5 py-2.5 text-base text-[#2A1A1F] dark:text-[#F2E9EC]"
              >
                {EVENT_TAGS.map((tag) => (
                  <option key={tag} value={tag}>
                    {tag}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="need-custom-event"
                className="block text-sm font-medium text-[#2A1A1F] dark:text-[#F2E9EC]"
              >
                Specific event / hackathon name (optional)
              </label>
              <input
                id="need-custom-event"
                type="text"
                maxLength={80}
                value={customEventName}
                onChange={(e) => setCustomEventName(e.target.value)}
                placeholder={`Defaults to ${eventTag} (e.g. Smart India Hackathon 2026)`}
                className="glass-input w-full rounded-[6px] px-3.5 py-2.5 text-base text-[#2A1A1F] placeholder:text-[#6B5058] dark:text-[#F2E9EC] dark:placeholder:text-[#A9959C]"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="need-team-size"
                className="block text-sm font-medium text-[#2A1A1F] dark:text-[#F2E9EC]"
              >
                Maximum team size (including you)
              </label>
              <select
                id="need-team-size"
                value={teamSize}
                onChange={(e) => setTeamSize(Number(e.target.value))}
                className="glass-input w-full rounded-[6px] px-3.5 py-2.5 text-base text-[#2A1A1F] dark:text-[#F2E9EC]"
              >
                {[2, 3, 4, 5, 6, 7, 8, 9, 10].map((size) => (
                  <option key={size} value={size}>
                    {size} members
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="need-description"
                className="block text-sm font-medium text-[#2A1A1F] dark:text-[#F2E9EC]"
              >
                Project summary (optional)
              </label>
              <textarea
                id="need-description"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What are you building and what role do teammates take?"
                className="glass-input w-full rounded-[6px] px-3.5 py-2.5 text-base text-[#2A1A1F] placeholder:text-[#6B5058] dark:text-[#F2E9EC] dark:placeholder:text-[#A9959C]"
              />
            </div>
          </div>
        </section>

        <section className="glass rounded-[8px] p-6 space-y-5">
          <fieldset className="space-y-4">
            <legend className="font-serif text-xl font-bold text-[#2A1A1F] dark:text-[#F2E9EC]">
              Skills needed{' '}
              <span className="font-mono text-sm font-normal text-[#473138] tabular-nums dark:text-[#D4C3C9]">
                ({skillsNeeded.length} selected)
              </span>
            </legend>

            <div className="flex flex-wrap gap-2">
              {availableSkills.map((skill) => {
                const selected = skillsNeeded.some(
                  (s) => s.toLowerCase() === skill.toLowerCase()
                );
                return (
                  <button
                    key={skill}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleSkillNeeded(skill)}
                    className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-[6px] px-3 py-1.5 text-sm font-medium transition-colors whitespace-nowrap ${
                      selected
                        ? 'bg-[#8E2C4A] text-white'
                        : 'glass-input text-[#2A1A1F] dark:text-[#F2E9EC]'
                    }`}
                  >
                    {selected && (
                      <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    )}
                    <span>{skill}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex gap-2 pt-1">
              <label htmlFor="need-custom-skill" className="sr-only">
                Add custom required skill
              </label>
              <input
                id="need-custom-skill"
                type="text"
                value={customSkill}
                onChange={(e) => setCustomSkill(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddCustomSkill();
                  }
                }}
                placeholder="Add custom required skill"
                className="glass-input flex-1 rounded-[6px] px-3.5 py-2 text-sm text-[#2A1A1F] placeholder:text-[#6B5058] dark:text-[#F2E9EC] dark:placeholder:text-[#A9959C]"
              />
              <button
                type="button"
                onClick={handleAddCustomSkill}
                className="glass-input inline-flex items-center gap-1 rounded-[6px] px-4 py-2 text-sm font-semibold text-[#2A1A1F] hover:border-[#8E2C4A] whitespace-nowrap dark:text-[#F2E9EC]"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Add</span>
              </button>
            </div>
          </fieldset>
        </section>

        <section className="glass rounded-[8px] p-6 space-y-5">
          <h2 className="border-b border-[var(--glass-border)] pb-3 font-serif text-xl font-bold text-[#2A1A1F] dark:text-[#F2E9EC]">
            Availability
          </h2>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-0.5">
              <p className="text-sm font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]">
                Beginner friendly
              </p>
              <p className="text-sm text-[#473138] dark:text-[#D4C3C9]">
                Students who want to learn a required skill receive partial
                skill credit in match scores.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-pressed={beginnerFriendly}
              aria-checked={beginnerFriendly}
              onClick={() => setBeginnerFriendly((prev) => !prev)}
              className={`inline-flex min-h-[40px] items-center rounded-[6px] px-4 py-2 text-sm font-semibold whitespace-nowrap shrink-0 ${
                beginnerFriendly
                  ? 'bg-[#8E2C4A] text-white hover:bg-[#702038]'
                  : 'glass-input text-[#473138] dark:text-[#D4C3C9]'
              }`}
            >
              <span>
                {beginnerFriendly ? 'Beginner friendly: On' : 'Experienced only'}
              </span>
            </button>
          </div>

          <div className="border-t border-[var(--glass-border)] pt-4">
            <button
              type="button"
              aria-expanded={showSlotGrid}
              onClick={() => setShowSlotGrid((prev) => !prev)}
              className="flex w-full items-center justify-between gap-3 text-left text-sm font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]"
            >
              <span>
                Preferred meeting slots ({preferredSlots.length} selected
                {preferredSlots.length > 0
                  ? `: ${preferredSlots
                      .slice(0, 3)
                      .map((s) => s.replace('-', ' '))
                      .join(', ')}${preferredSlots.length > 3 ? '…' : ''}`
                  : ''}
                )
              </span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-[#8E2C4A] transition-transform dark:text-[#E49CB8] ${
                  showSlotGrid ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            {showSlotGrid && (
              <div className="mt-4">
                <FreeSlotGrid
                  selectedSlots={preferredSlots}
                  onChange={setPreferredSlots}
                  legendLabel="Preferred meeting slots"
                />
              </div>
            )}
          </div>
        </section>

        {!editingNeedId && (
          <section className="glass rounded-[8px] p-5">
            {user && isVerified && cloudProfile ? (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]">
                    <Cloud className="h-4 w-4 text-[#8E2C4A] dark:text-[#E49CB8]" aria-hidden="true" />
                    <span>Publish to shared Find a Team board</span>
                  </p>
                  <p className="text-xs text-[#473138] dark:text-[#D4C3C9]">
                    Saves this team in Cloud Firestore so other student accounts
                    can discover it and send join requests.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={publishToCloud}
                  onClick={() => setPublishToCloud((prev) => !prev)}
                  className={`min-h-[38px] rounded-[6px] px-4 py-1.5 text-sm font-semibold ${
                    publishToCloud
                      ? 'bg-[#8E2C4A] text-white'
                      : 'glass-input text-[#473138] dark:text-[#D4C3C9]'
                  }`}
                >
                  {publishToCloud ? 'Sharing: On' : 'Local only'}
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
                <p className="text-[#473138] dark:text-[#D4C3C9]">
                  Sign in with a verified student account to publish this team
                  to Cloud Firestore for other students to join.
                </p>
                <button
                  type="button"
                  onClick={() => onOpenAuth('login')}
                  className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#8E2C4A] px-3.5 py-2 text-sm font-semibold text-white hover:bg-[#702038]"
                >
                  <LogIn className="h-4 w-4" aria-hidden="true" />
                  <span>Sign in to publish</span>
                </button>
              </div>
            )}
          </section>
        )}

        <div className="glass-elevated sticky bottom-4 z-20 flex flex-wrap items-center justify-between gap-3 rounded-[8px] p-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="submit"
              disabled={publishing}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-[6px] bg-[#8E2C4A] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#702038] disabled:opacity-60 whitespace-nowrap"
            >
              {editingNeedId ? (
                <>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  <span>Save changes</span>
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {publishing
                      ? 'Publishing team…'
                      : publishToCloud && cloudProfile && isVerified
                        ? 'Create & publish team'
                        : 'Post project need'}
                  </span>
                </>
              )}
            </button>
            {editingNeedId && (
              <button
                type="button"
                onClick={resetForm}
                className="glass-input inline-flex min-h-[44px] items-center gap-1.5 rounded-[6px] px-4 py-2.5 text-sm font-semibold text-[#2A1A1F] hover:border-[#8E2C4A] whitespace-nowrap dark:text-[#F2E9EC]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
                <span>Cancel edit</span>
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => onNavigate('matches')}
            className="glass-input inline-flex min-h-[44px] items-center gap-2 rounded-[6px] px-5 py-2.5 text-sm font-semibold text-[#2A1A1F] hover:border-[#8E2C4A] whitespace-nowrap dark:text-[#F2E9EC]"
          >
            <span>Go to ranked matches</span>
          </button>
        </div>
      </form>

      <section className="glass rounded-[8px] p-6 space-y-4">
        <div>
          <h2 className="font-serif text-xl font-bold text-[#2A1A1F] dark:text-[#F2E9EC]">
            Saved project needs
          </h2>
          <p className="mt-1 text-sm text-[#473138] dark:text-[#D4C3C9]">
            Select which project need is active for Matches and Team views.
          </p>
        </div>

        <ul className="divide-y divide-[var(--glass-border)] border-t border-[var(--glass-border)]">
          {needs.map((need) => {
            const isActive = need.id === activeNeedId;
            return (
              <li key={need.id} className="py-4 first:pt-4 last:pb-0">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <p className="inline-flex items-center gap-1.5 text-sm text-[#473138] dark:text-[#D4C3C9]">
                      <EventLogo
                        tag={need.eventTag}
                        className="h-4 w-4 text-[#8E2C4A] dark:text-[#E49CB8] shrink-0"
                      />
                      <span>
                        {need.eventTag} · {need.teamSize} members
                      </span>
                    </p>
                    <p className="text-base font-semibold text-[#2A1A1F] dark:text-[#F2E9EC]">
                      {need.projectName}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleStartEdit(need)}
                      aria-label={`Edit ${need.projectName}`}
                      className="glass-input inline-flex min-h-[34px] items-center gap-1 rounded-[6px] px-2.5 py-1 text-sm font-medium text-[#473138] hover:border-[#8E2C4A] hover:text-[#8E2C4A] dark:text-[#D4C3C9] dark:hover:text-[#E49CB8]"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      <span className="hidden sm:inline">Edit</span>
                    </button>
                    {needs.length > 1 && confirmDeleteId !== need.id && (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(need.id)}
                        aria-label={`Delete ${need.projectName}`}
                        className="glass-input inline-flex min-h-[34px] min-w-[34px] items-center justify-center rounded-[6px] text-[#473138] hover:text-[#8E2C4A] dark:text-[#D4C3C9]"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    )}
                    {needs.length > 1 && confirmDeleteId === need.id && (
                      <div className="glass-input inline-flex items-center gap-1.5 rounded-[6px] px-2 py-1">
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteNeed(need.id);
                            if (editingNeedId === need.id) {
                              resetForm();
                            }
                            setConfirmDeleteId(null);
                          }}
                          className="rounded-[4px] bg-[#8E2C4A] px-2 py-0.5 text-sm font-semibold text-white hover:bg-[#702038]"
                        >
                          Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-1.5 py-0.5 text-sm font-medium text-[#473138] hover:text-[#2A1A1F] dark:text-[#D4C3C9]"
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <p className="mt-2 text-sm text-[#473138] dark:text-[#D4C3C9]">
                  Needs: {need.skillsNeeded.join(', ')}
                </p>

                <div className="mt-3 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => onSelectActiveNeed(need.id)}
                    className={`rounded-[6px] px-3.5 py-1.5 text-sm font-semibold whitespace-nowrap ${
                      isActive
                        ? 'bg-[#8E2C4A] text-white'
                        : 'glass-input text-[#2A1A1F] dark:text-[#F2E9EC]'
                    }`}
                  >
                    {isActive ? 'Active need' : 'Set active'}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onSelectActiveNeed(need.id);
                      onNavigate('matches');
                    }}
                    className="text-sm font-semibold text-[#8E2C4A] hover:underline dark:text-[#E49CB8]"
                  >
                    View matches
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
