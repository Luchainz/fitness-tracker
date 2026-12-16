// The picture tour (owner, Dec 12; reworked Dec 15 for the new app, trimmed again Dec 15 night: outdated slides out): a short swipe-through with a real picture of
// each screen, what's on it, what to tap and what you can explore. Offered at the end of sign-up, skip any time,
// always in Settings. Pictures in /public/tour/<img>.jpg, shot from the "Just looking" demo account
// (script docs/tour-shots.cjs; re-run it after UI changes). 12 slides.
export type TourSlide = { img: string; title: string; what: string; tap: string; explore?: string; href: string; gidd?: boolean };

export const TOUR_SLIDES: TourSlide[] = [
  { img: "01-home", title: "Home: your week", href: "/", what: "Your week on top and what's coming up today.", tap: "Tap a day to see it. Tap + to put a workout on a day.", explore: "Swipe the week to look back or ahead." },
  { img: "02-quick", title: "6 shortcuts, if you want them", href: "/", what: "Six spots on Home for what isn't one tap away: Journal, Water, Build, Nutrition, Achievements and more.", tap: "Show all 6, just 3, or none: tap ⋯ on your week, then Edit Home.", explore: "Water adds 8 oz with each tap." },
  { img: "03-workouts", title: "Workouts, curated by Giddit", href: "/workout", what: "Build your own, or pick a group made for you: Quick, Women's, Men's, Athlete, Rehab, Stretch and Cardio.", tap: "Tap Gym or Home at the top and every workout fits where you are.", explore: "Every group is for everyone." },
  { img: "04-workout", title: "A workout", href: "/workout/browse/str-full-body-db", what: "The exercises in plain words, Light / Moderate / Heavy, and Start.", tap: "Tap Start, or ⋯ to save, share, edit or repeat it.", explore: "Repeat puts it on your calendar once or more often." },
  { img: "05-build", title: "Build your own", href: "/workout/categories", what: "Upper body, Abs & core, Lower body or Full body, then the area you want.", tap: "Tap an area like Chest, then + on the exercises you want.", explore: "Giddit suggests one that pairs well as a superset." },
  { img: "06-bag", title: "Your bag", href: "/workout/categories?m=Chest", what: "What you're building right now. The bar at the bottom shows how many.", tap: "Start now, pick a day, or save it as a workout.", explore: "A warm-up and cool-down are added for you." },
  { img: "07-menu", title: "One ⋯ menu", href: "/workout", what: "Every option lives in the ⋯ menu, the same on every exercise and workout.", tap: "Tap ⋯ to save, share, move, swap or watch it on YouTube.", explore: "Tap an exercise's name for how-to steps." },
  { img: "08-live", title: "During a workout", href: "/train", what: "One list, the part you're on marked Now. The bar at the bottom has the clock and one ⋯ for everything else.", tap: "✓ a set. Tap the clock to pause. ⋯ to save, time your rest, finish later or stop.", explore: "Warm-up and cool-down have Skip on top." },
  { img: "09-journal", title: "Your journal", href: "/journal", what: "One page a day: your workout, water, meals and notes.", tap: "Tap Journal on Home.", explore: "It stays on that day. Look back any time." },
  { img: "10-activity", title: "Activity", href: "/progress", what: "How you're doing: your week, your lifts, your body and your goals.", tap: "Tap a section to open it.", explore: "Badges and streaks grow every time you show up." },
  { img: "11-settings", title: "Make it yours", href: "/profile", what: "About you (height, weight, age), your level, injuries, what shows up, light or dark.", tap: "Turn off anything you don't use. It disappears from the app.", explore: "This tour lives here too." },
  { img: "12-gidd", title: "Giddit, here to help", href: "/gidd", gidd: true, what: "He can show you around the app, build workouts and plans, log meals, or make changes mid-workout.", tap: "Tap Giddit in the middle of the bottom bar (or on the left of the workout bar) and just ask.", explore: "Rather do it yourself? Switch him off in Settings. Everything still works." },
];
