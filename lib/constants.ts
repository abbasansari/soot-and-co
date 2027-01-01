export const BRAND = {
  name: "Soot & Co.",
  urduName: "سوٹ اینڈ کو",
  urduMark: "سوٹ",
  domain: "sootandco.com",
  location: "Jalalpur Jattan & Gujrat, Pakistan",
  launchSeason: "Summer 2027",
  dropLabel: "SUMMER ’27 DROP",
} as const;

export const COPY = {
  topStrip: "NATIONWIDE DELIVERY ACROSS PAKISTAN",
  heroUrduHeadline: "سوٹ اینڈ کو — جلد آ رہا ہے",
  heroUrduSubline: "گرمیوں کے لیے خالص کاٹن اور نفیس شلوار قمیض",
  heroEnglishSubtitle:
    "Woven to Breathe. Launching Summer 2027 — Unstitched & Stitched Menswear.",
  waitlistHeading: "Join the Early Access List",
  waitlistUrdu: "سب سے پہلے خبر پائیں",
  waitlistNameLabel: "Name",
  waitlistNamePlaceholder: "Your name (optional)",
  waitlistContactLabel: "WhatsApp Number or Email",
  waitlistContactPlaceholder: "e.g. 0300 1234567 or you@email.com",
  waitlistSubmit: "Notify Me at Launch",
  waitlistSuccess:
    "Shukriya! You are on the list — we will message you the moment the Summer ’27 drop opens.",
  promises: [
    {
      title: "Pre-Shrunk & Colorfast",
      description: "Quality-tested summer cotton & wash-and-wear.",
    },
    {
      title: "Unstitched & Stitched",
      description: "Classic 4.5m cuts and tailored essentials.",
    },
    {
      title: "Nationwide Dispatch",
      description: "Fast COD & prepaid delivery across Pakistan.",
    },
  ],
} as const;

export const LINKS = {
  whatsapp:
    "https://wa.me/923334137679?text=Assalam-o-Alaikum%20Soot%20%26%20Co.%2C%20I%20would%20like%20to%20inquire%20about%20your%20upcoming%20Summer%202027%20collection.",
  whatsappNumber: "+92 333 4137679",
  instagram: "https://instagram.com/sootandco",
  tiktok: "https://tiktok.com/@sootandco",
} as const;

export const SOCIALS = [
  { label: "Instagram", handle: "@sootandco", href: LINKS.instagram },
  { label: "TikTok", handle: "@sootandco", href: LINKS.tiktok },
] as const;
