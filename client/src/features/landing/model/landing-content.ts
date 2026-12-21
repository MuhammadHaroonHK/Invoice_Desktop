import {
  BarChart3,
  Building2,
  CheckCircle2,
  Cloud,
  FileText,
  Headphones,
  Laptop,
  Layers,
  MessageCircle,
  Package,
  Printer,
  ReceiptText,
  ShieldCheck,
  Smartphone,
  Store,
  Wallet,
  Wrench,
  type LucideIcon,
} from "lucide-react"

export interface LandingFeature {
  title: string
  description: string
  icon: LucideIcon
}

export const landingFeatures: LandingFeature[] = [
  {
    title: "Repair-ready invoices",
    description:
      "Turn a repair job into a clean invoice with parts, labour and a job reference in seconds.",
    icon: ReceiptText,
  },
  {
    title: "Spare parts & services",
    description:
      "Keep a searchable catalog of repair services, spare parts and fixed prices.",
    icon: Wrench,
  },
  {
    title: "Payments & balances",
    description:
      "Record cash, card, bank transfer, Easypaisa or JazzCash and see what is still due.",
    icon: Wallet,
  },
  {
    title: "Daily & monthly reports",
    description:
      "See invoiced, received and outstanding totals without exporting a spreadsheet.",
    icon: BarChart3,
  },
  {
    title: "Your brand on every PDF",
    description:
      "Your shop name, logo, address and phone appear on every invoice and download.",
    icon: FileText,
  },
  {
    title: "Multi-shop control",
    description:
      "Platform admins can onboard shops, control access and keep every tenant isolated.",
    icon: Layers,
  },
]

export interface LandingUseCase {
  title: string
  description: string
  icon: LucideIcon
}

export const landingUseCases: LandingUseCase[] = [
  {
    title: "Printer & copier repair",
    description: "Log service jobs, parts and pickup/delivery charges.",
    icon: Printer,
  },
  {
    title: "Computer & laptop repair",
    description: "Keep diagnostics, parts and labour on one invoice.",
    icon: Laptop,
  },
  {
    title: "Mobile & device repair",
    description: "Track accessories, repairs and repeat customers.",
    icon: Smartphone,
  },
  {
    title: "Appliance service",
    description: "Manage on-site jobs and outstanding balances.",
    icon: Wrench,
  },
  {
    title: "Accessories & parts",
    description: "Sell fast-moving parts with clear pricing.",
    icon: Package,
  },
  {
    title: "Multi-branch shops",
    description: "Give every branch its own workspace and login.",
    icon: Building2,
  },
]

export interface LandingStep {
  number: string
  title: string
  description: string
  icon: LucideIcon
}

export const landingSteps: LandingStep[] = [
  {
    number: "01",
    title: "Start your free trial",
    description:
      "Start a chat and we will set up your shop workspace for a free trial.",
    icon: MessageCircle,
  },
  {
    number: "02",
    title: "Add your services",
    description:
      "Add your logo, repair services, spare parts and prices. We can help with the setup.",
    icon: Wrench,
  },
  {
    number: "03",
    title: "Invoice and get paid",
    description:
      "Create branded invoices, record payments and track every outstanding balance.",
    icon: ReceiptText,
  },
]

export const landingTrustItems = [
  { label: "Cloud-based", icon: Cloud },
  { label: "PDF invoices", icon: FileText },
  { label: "Multi-shop", icon: Store },
  { label: "Chat support", icon: Headphones },
]

export const landingStats = [
  {
    value: "Cloud",
    label: "Your shop on any screen",
    icon: Cloud,
  },
  {
    value: "7 days",
    label: "Free trial to get started",
    icon: CheckCircle2,
  },
  {
    value: "4 plans",
    label: "Monthly, 6 months, 1 year or one-time",
    icon: ShieldCheck,
  },
  {
    value: "Chat",
    label: "Direct help from our team",
    icon: MessageCircle,
  },
]

export const planFeatures = {
  monthly: [
    "Unlimited invoices",
    "Services & spare parts",
    "Payments & balances",
    "Branded PDF invoices",
    "Daily & monthly reports",
    "Chat support",
  ],
  sixMonths: [
    "Everything in Monthly",
    "Priority onboarding",
    "Free data import",
    "Branded PDF invoices",
    "Daily & monthly reports",
    "Chat support",
  ],
  oneYear: [
    "Everything in 6 Months",
    "Extra savings over monthly",
    "Priority onboarding",
    "Free data import",
    "Daily & monthly reports",
    "Priority chat support",
  ],
  oneTime: [
    "Everything in 1 Year",
    "Lifetime updates",
    "No renewals",
    "Branded PDF invoices",
    "Daily & monthly reports",
    "Priority chat support",
  ],
} as const

export const landingFaqs = [
  {
    question: "What is included in the free trial?",
    answer:
      "The trial gives you the full workspace for the number of days shown above — invoices, services, payments, reports and branded PDFs. No card is required to start.",
  },
  {
    question: "Can I change my plan later?",
    answer:
      "Yes. You can move between the monthly, 6-month, 1-year and one-time plans. Start a chat and we will update your shop.",
  },
  {
    question: "Do you support more than one shop?",
    answer:
      "Yes. Each shop gets its own isolated workspace, users and branding. A platform administrator can create and manage every shop from one console.",
  },
  {
    question: "Can I put my logo on invoices?",
    answer:
      "Yes. Upload your logo in Shop settings and it appears in the app, on invoice pages and in downloaded PDF invoices.",
  },
  {
    question: "How do I get help?",
    answer:
      "Use the chat button on this page or email the support address in the footer. We help with setup, data import and day-to-day questions.",
  },
]
