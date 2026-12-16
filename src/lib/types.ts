// Data saved on the device (handoff section 5, stage 1 subset). Weights are text so a set can hold
// a number of pounds ("50"), nothing (bodyweight) or a band label ("heavy band").

export const BODY_PARTS = ["Chest", "Back", "Shoulders", "Arms", "Legs", "Glutes", "Core", "Full body"] as const;
export type BodyPart = (typeof BODY_PARTS)[number];
export type BlockPart = BodyPart | "HIIT";

export const EQUIPMENT = ["Dumbbells", "Kettlebell", "Barbell", "Bands", "Machine", "Cable", "Bodyweight", "Other"] as const;
export type Equipment = (typeof EQUIPMENT)[number];

// Kinds of day (owner, Dec 10): lifting days, then cardio and classes, then the easy days. "Type your own" covers the rest.
export const KINDS_OF_DAY = [
  "Leg day", "Push day", "Pull day", "Upper body", "Full body", "Arms", "Glutes", "Core",
  "HIIT", "Cardio", "Running", "Boxing", "Yoga", "Pilates",
  "Stretch & mobility", "Rest & recovery", "Rehab", "Plyometrics", "Seated",
];
/** Kinds of day that have ready-made workouts to start from (Builder shows a link). */
export const KIND_TO_CATEGORY: Record<string, string> = {
  HIIT: "hiit", Cardio: "cardio", Running: "cardio", Boxing: "cross", Yoga: "yoga", Pilates: "pilates",
  "Stretch & mobility": "mobility", "Rest & recovery": "mobility", Rehab: "lowimpact", Plyometrics: "athletic", Seated: "adaptive",
  "Low impact": "lowimpact", Athletic: "athletic", "Cross-training": "cross",
};

export type Exercise = {
  id: string;
  name: string;
  body_part: BodyPart;
  equipment: Equipment;
  target: string;
  secondary: string[];
  steps: string[];
  notes?: string;
  mine?: boolean; // a custom exercise only this person sees
  kind?: "reps" | "timed"; // your own exercise: done for reps or for time (owner, Dec 16)
};

export type SetEntry = {
  done: boolean;
  target: number; // reps, or seconds for a timed set
  weight: string; // "" = body
  skipped?: boolean; // passed on today, kept so you can see it later (owner, Dec 10)
  rest?: number; // seconds of rest after this set, when it differs from the move's (Giddit: "1 min, then 2 min")
};

export type WorkoutExercise = {
  uid: string;
  exerciseId: string;
  name: string;
  equipment: string;
  kind: "reps" | "timed";
  rest: number; // seconds between sets; 0 = no rest timer
  superset?: string; // letter A, B, C…
  perSide?: boolean; // done on each side: every set is twice the work
  sets: SetEntry[];
};

export type Block = {
  uid: string;
  part: BlockPart;
  from?: string; // "From Wed, Nov 25" when plugged in from a past day
  exercises: WorkoutExercise[];
  partner?: Partner; // a friend who did this block with you (Train together)
};

export type Extra = {
  uid: string;
  name: string;
  details: string;
  where: "warmup" | "after";
  done: boolean;
  skipped?: boolean; // passed on today (owner, Dec 10)
  auto?: boolean; // picked for you by Build my own (owner, Dec 15): refreshed when the parts change until you swap it
};

export type WorkoutStatus = "planned" | "in_progress" | "paused" | "completed" | "incomplete";

export type Workout = {
  id: string;
  name: string;
  kind: string; // kind of day: "Leg day", custom text…
  date: string; // YYYY-MM-DD
  status: WorkoutStatus;
  createdAt: number;
  startedAt?: number;
  finishedAt?: number;
  elapsedMs: number; // time already counted (pauses excluded)
  runningSince?: number; // set while the clock runs
  waiting?: boolean; // started but the clock isn't on yet (owner, Dec 15): warm up first, press Start clock when ready
  clockOn?: boolean; // the clock has been started at least once
  blocks: Block[];
  /** Giddit's recommended part order, saved the first time you drag parts around (owner, Dec 15), for "Reset". */
  recOrder?: string[];
  extras: Extra[];
  noWarmup?: boolean; // "No warm-up today": the warm-up card folds to one line
  feeling?: number; // 1–5, journal card at the end
  felt?: string; // "How did that feel?" (owner, Dec 15): one tap after a workout, e.g. "glad"; sets effort when it says easy or hard
  effort?: "easy" | "right" | "tough"; // How hard was that? (owner, Dec 12): only for next time's progression, never to make today easier
  routineId?: string; // the routine it came from
  scheduleId?: string; // the routine schedule it came from (once or weekly)
  programId?: string; // the program run it belongs to (3.19)
  libraryId?: string; // the ready-made workout it came from (3.4 Browse)
  sent?: { rid: string; from: string }; // sent by someone (3.13): their send's recipient row, and "From <name>"
  withFriend?: { id: string; name: string; color: string }; // Train together: who this workout is planned with
  together?: { from: string; sharedId: string; ownerId: string; name: string }; // blocks a friend logged with you, put on your calendar
  note: string;
};

export type Draft = { name: string; kind: string; date: string; blocks: Block[]; extras: Extra[]; noWarmup?: boolean; noCooldown?: boolean };

export type Profile = {
  firstName: string;
  lastName: string;
  birthday: string;
  tips: boolean;
  workoutsAWeek: "0-1" | "2-4" | "5+";
  level: 0 | 1 | 2;
  goals: string[];
  enjoys: string[];
  createdAt: number;
  heightIn?: number; // optional (owner, Dec 15): asked at sign-up, changeable in Settings
  age?: number; // optional, a plain number (no birthday needed)
};

export type Routine = {
  id: string;
  name: string;
  kind: string;
  blocks: Block[];
  createdAt: number;
  timesUsed: number;
  lastUsed?: string; // YYYY-MM-DD
  extras?: Extra[]; // warm-up and cool-down lists, kept when a ready-made workout is saved as your own
  libraryId?: string; // the ready-made workout it was saved from
  planDay?: string; // "<plan id>:<day 0–6>": the day of one of your plans, made when the plan starts (not listed)
};

/** Your own plan (owner, Dec 12: "build out day or week long programs, name them, send them, do it again with
 * yoga added"). Each day of the week holds any of your workouts, in order (one day can be push + core + yoga). */
export type MyPlan = {
  id: string;
  name: string;
  days: string[][]; // 7 days, Monday first: routine ids; empty = rest day
  createdAt: number;
  weeks?: number; // how long it runs once started
  startDate?: string; // the Monday it started, while it runs
  from?: string; // who sent it
};

/** A routine put on a date, once or every week (schema: routine_schedules). */
export type Schedule = {
  id: string;
  routineId: string;
  date: string; // first day
  repeat: "once" | "weekly";
  skip: string[]; // days taken off (a deleted plan), or already made into a workout
  until?: string; // last day a weekly schedule runs (your own plans run for a set number of weeks)
};

export type MealCategory = "breakfast" | "lunch" | "dinner" | "snack" | "beverage" | "other";
export type Meal = {
  uid: string; cat: MealCategory; time: string; text: string; serving?: string; kcal?: number; protein?: number; carbs?: number; fat?: number;
  counted?: "auto" | "none"; // auto = numbers filled in from the food databases from the words; none = no food found in them
  src?: string; // where the numbers came from: "USDA", "Open Food Facts · Brand", "Label scan", "You entered" (accuracy, Dec 12)
  micros?: Micros; // fiber, sugar, sodium, vitamins… when the food database had them
  planned?: boolean; // planned, not eaten yet (owner, Dec 15): a future day, or later today; doesn't count until ticked
  said?: string; // the words it was logged from ("1.5 chicken breasts"), so it can be saved as a meal and looked up again
};

/** Journal entry (3.8): one per day. Body weight here is also the day's weigh-in for the weight goal (3.11). */
export type JournalEntry = {
  date: string;
  sleepMin?: number;
  bed?: string; // "HH:MM" went to sleep (owner, Dec 10: ask bedtime and wake-up, work out the hours)
  woke?: string; // "HH:MM" woke up
  weight?: number; // lb
  wake?: number; // 1–5, Drained → Great
  meals: Meal[];
  notes: string;
  diet?: string; // weight goal "Diet lately"
  feel?: string; // weight goal "How I feel"
  mood?: number; // Quick check-in (Dec 9): 1–5, Rough → Great
  tags?: string[]; // Quick check-in: one-tap "Slept well", "Sore", "Ate well"…
  water?: number; // cups, from before ounces (read through waterOz())
  waterOz?: number; // total ounces today (owner, Dec 10: a cup, a 16 oz or 32 oz bottle, or type it)
  waterLog?: { uid: string; oz: number; time: string }[];
  steps?: number; // typed in on Home (owner, Dec 10); from Apple Health once there is an iPhone app
  times?: Partial<Record<"water" | "steps" | "weight" | "mood", string>>; // optional time of the last log, "HH:MM"
  // Every log with its time (owner, Dec 10: "if I log multiple ones let me see it"). steps / weight / mood / notes
  // above are kept as the latest (notes: all of them joined) so goals, rings and exports keep working.
  stepsLog?: { uid: string; time: string; n: number }[];
  weightLog?: { uid: string; time: string; lb: number }[];
  moodLog?: { uid: string; time: string; v: number }[];
  noteLog?: { uid: string; time: string; text: string }[];
  hidPrompts?: string[]; // journal prompts closed for this day
  updatedAt: number;
};

/** My goals (3.12). */
export type Goal = {
  id: string;
  type: "strength" | "fitness" | "custom";
  title: string; // exercise name, "Push-ups in a row", or the custom goal text
  exerciseId?: string;
  start: number;
  goal: number;
  now: number;
  unit: string; // lb, reps, minutes, miles
  step: number;
  startDate: string;
  endDate: string;
  done?: string; // date a custom goal was marked done
  createdAt: number;
};

/** Weight goal (3.11). */
export type WeightGoal = { startLb: number; startDate: string; targetLb: number; months: number };

/** A program's edits (3.19 Edit any day): "Push day|all" (every week) or "Push day|w1" (one week) → its moves. */
export type ProgramItem = { slot?: string; lv?: number | null; own?: string; sets?: number; reps?: number; wt?: number }; // sets/reps: this move only (reps = seconds on timed days)
export type ProgramChoice = { name: string; kind: string; days: number; lv: number; weeks: number; body: string; ov: Record<string, ProgramItem[]> };

/** A program saved, running or done (schema: program_runs, saved_items). */
export type ProgramRun = ProgramChoice & {
  id: string;
  status: "saved" | "active" | "ended" | "finished";
  startDate?: string; // a Monday
  createdAt: number;
};

/** Learn (3.17): what was read and saved, and requests that go to the admin. */
export type LearnState = { read: string[]; saved: string[]; requests: { text: string; date: string }[]; checkRequested?: string };

/** Theme colour (section 2): hue 0–360, strength (saturation) 0–100, brightness (lightness) 45–75. */
export type Theme = { h: number; s: number; l: number; name?: string };

/** Notification switches (3.22 step 6). */
export type Notify = { reminders: boolean; sent: boolean; requests: boolean; cheers: boolean; tips: boolean };

/** Profile + settings (3.22 step 4). Units stay lb for now (kg is a later step). */
export type Settings = { weekStart: "mon" | "sun"; rest: number; notify: Notify };

/** Train together (3.10 / 3.6): a friend who joined a block. Their sets are saved side by side with yours. */
export type Partner = { id: string; name: string; color: string; sets: Record<string, SetEntry[]>; sharedId?: string };

export type Data = {
  version: 1;
  profile: Profile | null;
  workouts: Record<string, Workout>;
  customExercises: Exercise[];
  favourites: string[];
  picks: string[]; // exercises picked in the library, waiting for the builder (the workout queue, lib/queue.ts)
  pickPairs?: Record<string, string>; // picked move → the pick it supersets with (Giddit recommends, lib/pairs.ts)
  queueRounds?: Record<string, number>;
  /** The one workout being built (owner, Dec 10: one builder). Kept between visits, so + anywhere adds to it. */
  foodGoal?: FoodGoal; // daily food goal (owner, Dec 10; macros and aim Dec 12)
  recentFoods?: SavedFood[]; // foods you've logged from search or scan, newest first (Food tab)
  draft?: Draft; // queue: sets for every move of a body part ("⟳ 3x" on its card); unset = 3
  mapBody?: "male" | "female"; // muscle map shape (3.3), remembered
  routines: Record<string, Routine>;
  schedules: Schedule[];
  saved: string[]; // bookmarks: "w:<workout id>", "r:<routine id>", "p:<program id>" or "l:<ready-made key>"
  journal: Record<string, JournalEntry>;
  goals: Goal[];
  weightGoal?: WeightGoal;
  programs: ProgramRun[];
  myPlans?: MyPlan[]; // your own named plans (lib/mine.ts)
  weekGoal?: { n: number; per: "week" | "month" }; // Home goal when the week is empty (owner, Dec 15)
  autoRest?: boolean; // Auto-start rest after every checked set (owner, Dec 15: off by default; timed workouts always do)
  restTipSeen?: boolean; // the one-time "Want rest to start on its own?" tip was shown
  collections?: Collection[]; // Saved > Made by me: your own named groups of your workouts (lib/collections.ts)
  learn: LearnState;
  ownGoals: { id: string; text: string; done?: string }[]; // Achievements: My own goals (3.20)
  theme?: Theme;
  mode?: "light" | "dark"; // appearance (owner, Dec 10: light by default)
  share?: { history?: boolean; badges?: boolean; plans?: boolean }; // what friends see (owner, Dec 10); unset = shared
  settings?: Settings;
  fit?: { joints?: boolean }; // ready-made workouts: easy on joints (3.4), remembered
  places?: { id: string; name: string; equipment: Equipment[]; items?: string[]; custom?: string[] }[]; // Home / Gym / Outdoors: what each has (lib/places.ts)
  quick?: string[]; // old: picked Home Shortcuts (no longer read; the 6 are fixed now)
  quickShow?: 0 | 3 | 6; // Home Shortcuts (owner, Dec 15): show all 6, the first 3, or none (Edit Home); unset = 6
  trainAt?: "gym" | "home" | "none"; // where you train today (Workouts switch, owner Dec 15); unset = moves as written
  homeGear?: string[]; // what you have at home (GEAR ids), ticked once under "Home, I have some equipment"
  place?: string; // "mine" = fit ready-made workouts to what I have; unset = every move as written
  gear?: string[]; // what I usually have to train with (GEAR ids, lib/places.ts); unset = a full gym (owner, Dec 10)
  gearCustom?: string[]; // things I typed that aren't on the list
  libSwaps?: Record<string, Record<string, string>>;
  music?: "spotify" | "apple"; // the music app the Music button opens // ready-made workout key → move name → the move to do instead ("Always")
  media?: Record<string, MediaMeta>; // photos, videos and files (Dec 9); the files themselves stay on this device (IndexedDB)
  filters?: Record<string, { sel: Record<string, string[]>; sort: string }>; // each list page's last Filter & sort (owner, Dec 9)
  sharedSeen?: string[]; // shared blocks from friends already put on this calendar (Train together)
  shareLearning?: boolean; // "Help Giddit learn" (anonymous patterns, Dec 12); off only when false
  gid?: { workouts: number; plans: number; changes: number; logs: number; since: number }; // what Giddit has done for you (shown on You)
  mealPlan?: MealPlan; // the week's meal plan the assistant made (shown on Home, Dec 12)
  meals?: SavedMeal[]; // your named meals, like "Taco bowl" (owner, Dec 15), made here or sent to you
  mealPlans?: MealPlan[]; // other meal plans you kept (sent to you, or set aside); mealPlan is the one in use
  track?: "new" | "some" | "exp" | "athlete"; // Where you're starting (Workouts, Dec 12): brand new / some experience / I got this ("athlete" = old "exp")
  homeCards?: string[]; // Home cards switched on (Edit Home, Dec 12); unset = the defaults in components/HomeEdit
  programStart?: string; // day 1 of the 12-week program timeline on Progress (Master UI, Dec 12)
  sentPlans?: SentPlan[]; // plans the assistant built for someone else (Workouts → Sent & Shared, Master UI Dec 12)
  waterGoal?: number;
  giddFacts?: { text: string; at: string }[]; // what the person told Giddit (round 24), shown and forgettable on /gidd
  giddCheck?: number; // completed workouts when Giddit last asked "keep going or switch it up?"
  hints?: Record<string, string>; // Giddit's suggestions put off with "Not now": key → the day (hidden 7 days)
  gidPhrases?: Record<string, string>; // what this person means by their own words, learned when they pick after "Which one?"
  sugTally?: Record<string, { pick: number; skip: number; asked?: boolean; off?: boolean }>; // Giddit's suggestions by kind: picked vs Not now
  prefer?: string[]; // what they told Giddit they'd like more of, after skipping his suggestions
  giddOn?: boolean; // Giddit Trainer switched on (unset) or off (false): free, do-it-yourself mode
  journalRows?: string[]; // Journal page rows that are off (Dec 15 notebook): "workout", "water", "breakfast"…
  helpWith?: ("food" | "water" | "photos" | "tips")[]; // what this person wants help with (everything optional, Dec 12); unset = all
  foodAvoid?: string[]; // foods I avoid (allergies, dislikes): Giddit's meal picks and plans leave them out
  limits?: string[]; // injuries and limits (lib/limits.ts): knees, back, shoulders, wrists, ankles, impact, seated
  runs?: Run[]; // finished runs, outdoor (GPS route) or treadmill (owner, Dec 12)
  foodBank?: { name: string; portion: string; kcal: number; protein: number; cat: "Proteins" | "Carbs" | "Fats & Produce" }[]; // your own foods for the Journal food bank // daily water goal in oz (Fuel & Hydration card); unset = 100
};

/** A plan built for someone else (Master UI, Dec 12): a workout and a meal plan fitted to them, shared as a
 * Guided Answers link (/guided#…) that shows exact weights, reps and food portions. */
export type FoodGoal = { kcal?: number; protein?: number; carbs?: number; fat?: number; aim?: "lose" | "maintain" | "gain"; rate?: number; auto?: boolean; heightIn?: number; sex?: "m" | "f" };
/** A food with its numbers for one serving (search, scan, or typed). */
/** One food in a meal, with the numbers the food databases gave for the amount typed. */
export type MealPart = { text: string; name: string; amount: string; kcal: number; protein: number; carbs: number; fat: number; src: string };
/** A named meal or recipe (owner, Dec 15: "taco bowls… I can have the ingredients… and send it to another member").
 *  The words are the ingredients for the whole recipe; numbers are for the whole recipe, divided by `makes` per serving. */
export type SavedMeal = {
  id: string; name: string; items: string; makes: number; createdAt: number; from?: string;
  kcal: number; protein: number; carbs: number; fat: number; micros?: Micros;
  parts?: MealPart[]; missing?: string[]; checked?: string; // what the numbers were looked up for
};
/** Micronutrients and the rest of the label, per serving, only when a food database gave them (never guessed). */
export type Micros = Partial<Record<"fiber" | "sugar" | "satFat" | "sodium" | "cholesterol" | "potassium" | "calcium" | "iron" | "vitC" | "vitD", number>>;
export type SavedFood = { name: string; brand?: string; serving: string; kcal: number; protein: number; carbs: number; fat: number; code?: string; src?: string; micros?: Micros; pack?: number /* servings in the whole container, from the label (scan) */ };
export type PlanMeal = { label: string; items: string; makes?: number /* the words are a whole recipe that makes this many servings; numbers are per serving */; kcal: number; protein: number; carbs?: number; fat?: number; micros?: Micros; missing?: string[] /* foods the databases didn't have */; checked?: string /* the words the numbers were looked up for */ };
/** A meal plan: one day of meals you repeat for `days` days. Built by you, or by the assistant and then edited. */
export type MealPlan = { id?: string; from?: string /* who sent it */; createdAt: number; days: number; name?: string; meals: PlanMeal[]; shopping: { aisle: string; items: string[] }[]; by?: "ai" | "me"; checkedAt?: number /* numbers checked against the food databases */ };

export type SentPlan = {
  id: string;
  name: string; // who it's for
  summary: string;
  createdAt: number;
  weightLb?: number;
  goalLb?: number;
  diet?: string;
  limits?: string;
  workout?: { name: string; blocks: Block[] };
  meals?: { label: string; items: string; kcal: number; protein: number }[];
};

/** A photo, video or file (owner, Dec 9). Where it belongs: one exercise in a workout (e.g. a new machine), the
 * workout itself (progress pics after), or a journal day. The file is in IndexedDB under `id`, on this device only. */
export type MediaMeta = {
  id: string;
  kind: "photo" | "video" | "file";
  type: string; // MIME type
  name: string;
  size: number; // bytes, as stored
  createdAt: number;
  where: "exercise" | "workout" | "journal";
  workoutId?: string;
  exerciseName?: string; // so "your photos of this" shows again next time the exercise comes up
  mealUid?: string; // a photo of a logged meal (Journal food diary, Dec 12)
  date: string; // YYYY-MM-DD it belongs to
};

/** A GPS fix on a run: latitude, longitude, ms since the start, altitude in metres when the phone gives one. */
export type RunPoint = [number, number, number, number?];
export type Run = {
  id: string; kind: "outdoor" | "treadmill"; startedAt: number; ms: number; miles: number; kcal: number; name: string;
  laps: { ms: number; miles: number }[]; points?: RunPoint[]; elevFt?: number; mph?: number; incline?: number; note?: string;
};

/** A named group of your own workouts (owner, Dec 15): Saved > Made by me, looks like a Curated card.
 *  author / visibility are shaped for a later "Made by members" shelf (not built): only what the author publishes. */
export type Collection = {
  id: string; name: string; tint: number; routineIds: string[]; createdAt: number;
  author?: string; visibility: "private" | "link" | "members";
};
