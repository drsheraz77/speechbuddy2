import { Link } from "wouter";
import { trpc } from "@/lib/trpc";

type Profile = {
  id: number;
  childName: string;
  totalStars: number;
  spentStars: number;
  currentStreak: number;
  longestStreak: number;
  exercisesCompleted: number;
  avatarEmoji: string | null;
  milestonesEarned: number;
  milestones: number[];
  weeklyActivity: { date: string; attempts: number }[];
};

function ProfileCard({ profile }: { profile: Profile }) {
  const weeklyTotal = profile.weeklyActivity.reduce((sum, day) => sum + day.attempts, 0);
  const availableStars = profile.totalStars - profile.spentStars;

  return (
    <article className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-md">
      <div className="flex items-center gap-4 p-5">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-purple-400 to-pink-400 text-2xl shadow">
          {profile.avatarEmoji ?? "🌟"}
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-lg font-bold text-gray-800">{profile.childName}</h2>
          <p className="text-sm font-semibold text-orange-500">🔥 {profile.currentStreak} day streak</p>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2 px-5 pb-5">
        <Summary label="Exercises" value={profile.exercisesCompleted} />
        <Summary label="Stars" value={availableStars} />
        <Summary label="This week" value={weeklyTotal} />
      </div>
      <div className="border-t border-gray-100 px-5 py-4">
        <p className="text-xs font-black uppercase tracking-wide text-gray-500">Weekly practice activity</p>
        <div className="mt-3 grid grid-cols-7 items-end gap-2" aria-label="Weekly practice activity chart">
          {profile.weeklyActivity.map((day) => {
            const height = Math.min(100, Math.max(8, day.attempts * 20));
            return (
              <div key={day.date} className="flex flex-col items-center gap-1">
                <div className="flex h-20 w-full items-end rounded-lg bg-purple-50">
                  <div className="w-full rounded-lg bg-purple-500" style={{ height: `${height}%` }} aria-label={`${day.attempts} practice moments`} />
                </div>
                <span className="text-[10px] font-bold text-gray-400">{new Date(`${day.date}T00:00:00Z`).toLocaleDateString(undefined, { weekday: "short" }).slice(0, 2)}</span>
              </div>
            );
          })}
        </div>
        <p className="mt-3 text-xs leading-5 text-gray-500">This summary counts practice activity only. It is not a pronunciation score or measure of speech ability.</p>
      </div>
    </article>
  );
}

function Summary({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl bg-purple-50 p-3 text-center">
      <div className="text-lg font-black text-gray-800">{value}</div>
      <div className="text-xs font-semibold text-gray-500">{label}</div>
    </div>
  );
}

export default function ParentDashboard() {
  const { data: profiles, isLoading, error } = trpc.parent.getAllProfiles.useQuery();

  return (
    <main className="min-h-screen bg-gradient-to-br from-purple-50 to-pink-50">
      <header className="bg-gradient-to-r from-purple-600 to-pink-500 px-4 pb-6 pt-10 text-white">
        <div className="mx-auto max-w-4xl">
          <Link href="/" className="text-sm font-bold text-white/80 hover:text-white">← Back to home</Link>
          <h1 className="mt-4 text-2xl font-bold">Parent Dashboard</h1>
          <p className="text-sm text-white/80">Review local practice activity for your profile.</p>
        </div>
      </header>
      <div className="mx-auto max-w-4xl px-4 py-6">
        {isLoading && <p className="py-16 text-center text-sm text-gray-500">Loading your practice summary…</p>}
        {error && <p role="alert" className="rounded-xl bg-red-50 p-4 text-center text-sm text-red-700">Could not load your practice summary. Please try again.</p>}
        {!isLoading && profiles?.length === 0 && <p className="rounded-2xl bg-white p-8 text-center text-gray-600">Set up a child profile first to see local practice activity.</p>}
        <div className="grid gap-4 md:grid-cols-2">{profiles?.map((profile) => <ProfileCard key={profile.id} profile={profile} />)}</div>
      </div>
    </main>
  );
}
