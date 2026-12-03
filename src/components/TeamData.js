import { Building2, PenTool, Users, Wrench, Calculator, Settings, Heart, GraduationCap } from 'lucide-react';

export const teamMembers = [
  {
    id: 1,
    slug: 'reto-amonn',
    name: 'Reto Amonn',
    position: 'Geschäftsführer / CEO',
    email: 'reto@reto-amonn.ch',
    specialization: 'Unternehmensführung, Architektur, Bauprojekte',
    description: 'Reto Amonn übernahm 1983 die Verantwortung für das Familienunternehmen und führt die Hans Amonn AG mit Engagement und Weitblick. Seine fundierte Ausbildung als Hochbauzeichner und Architekt bildet das Fundament für die erfolgreiche Unternehmensführung.',
    icon: Building2,
    hasPhoto: false
  },
  {
    id: 2,
    slug: 'roberta-amonn',
    name: 'Roberta Amonn',
    position: 'Administration & Organisation',
    email: 'roberta@reto-amonn.ch',
    specialization: 'Administration, Organisation, Familienunternehmen',
    description: 'Roberta Amonn ist die Ehefrau von Reto und eine wichtige Stütze des Familienunternehmens. Mit ihrer umfassenden Erfahrung in Administration und Organisation sorgt sie für reibungslose Abläufe und unterstützt das Team in allen organisatorischen Belangen.',
    icon: Heart,
    hasPhoto: false
  },
  {
    id: 3,
    slug: 'martin-brand',
    name: 'Martin Brand',
    position: 'Architekt',
    email: 'brand@reto-amonn.ch',
    specialization: 'Architekturplanung, Projektentwicklung, Technische Zeichnungen',
    description: 'Martin Brand ist seit fast den Anfängen ein treuer Begleiter von Reto Amonn. Mit seiner Doppelausbildung als Zeichner und Architekt verbindet er technische Präzision mit kreativer Gestaltung. Seine langjährige Partnerschaft mit Reto prägt die Qualität und den Erfolg der Hans Amonn AG.',
    icon: PenTool,
    hasPhoto: false
  },
  {
    id: 4,
    slug: 'beatriz-soares-araujo',
    name: 'Beatriz Soares Araujo',
    position: 'Architektin BA FH',
    email: 'beatriz@reto-amonn.ch',
    specialization: 'Innovative Materialien, Berechnungen, Nachhaltiges Bauen',
    description: 'Beatriz Soares Araujo bringt als frischgebackene Architektin (Abschluss Juni 2023) neue Energie und innovative Ideen ins Team. Ihre Leidenschaft für neue Materialien und präzise Berechnungen bereichert unsere Projekte mit zukunftsweisenden Lösungen und modernen Ansätzen.',
    icon: Calculator,
    hasPhoto: true,
    photoUrl: '/images/team/beatriz.jpg'
  },
  {
    id: 5,
    slug: 'jasmina-jungi',
    name: 'Jasmina Jungi',
    position: 'Kaufmännische Administration',
    email: 'jungi@reto-amonn.ch',
    specialization: 'Administrative Tätigkeiten, Büroorganisation, Kundenbetreuung',
    description: 'Jasmina Jungi tritt als Mitarbeiterin der kaufmännischen Administration in die Firma ein. Ihr Tätigkeitsbereich umfasst insbesondere administrative Aufgaben zur Unterstützung des Teams und Sicherstellung reibungsloser Abläufe.',
    icon: Users,
    hasPhoto: false
  },
  {
    id: 6,
    slug: 'cristian-amaya-orrego',
    name: 'Cristian Amaya Orrego',
    position: 'Polybauer EFZ / Zeichner EFZ',
    email: 'amaya@reto-amonn.ch',
    specialization: 'Technische Zeichnungen, Bauausführung',
    description: 'Cristian Amaya Orrego kombiniert praktische Bauerfahrung als Polybauer mit technischen Zeichnerfähigkeiten. Diese Kombination ermöglicht es ihm, realitätsnahe und umsetzbare Planungen zu erstellen.',
    icon: Wrench,
    hasPhoto: false
  },
  {
    id: 8,
    slug: 'daniel-it-support',
    name: 'Daniel',
    position: 'IT Support',
    email: 'help@doktor-pc.ch',
    specialization: 'IT-Support, Systemadministration, Technische Betreuung',
    description: 'Daniel ist unser zuverlässiger IT-Experte, der für die technische Infrastruktur und den reibungslosen Betrieb aller IT-Systeme sorgt. Mit seiner umfassenden Erfahrung gewährleistet er, dass unsere digitalen Arbeitsabläufe stets optimal funktionieren.',
    icon: Settings,
    hasPhoto: false
  },
  {
    id: 10,
    slug: 'rayna-mridha',
    name: 'Rayna Mridha',
    position: 'Zeichnerin EFZ in Ausbildung',
    email: 'mridha@reto-amonn.ch',
    specialization: 'CAD-Zeichnungen, Planungsassistenz',
    description: 'Rayna Mridha absolviert bei uns ihre Ausbildung zur Zeichnerin EFZ. Wir freuen uns, sie auf ihrem Weg zu begleiten und ihr Talent zu fördern.',
    icon: GraduationCap,
    hasPhoto: true,
    photoUrl: '/images/team/rayna.jpg'
  },
  {
    id: 11,
    slug: 'sirin-boutouil',
    name: 'Sirin Boutouil',
    position: 'Kauffrau EFZ in Ausbildung',
    email: '',
    specialization: 'Dienstleistung und Administration',
    description: 'Sirin Boutouil hat im August 2026 ihre Ausbildung zur Kauffrau EFZ bei der Hans Amonn AG begonnen, nachdem sie uns bereits während ihres Praktikums unterstützt hat. Wir freuen uns, sie auf ihrem Weg zu begleiten.',
    icon: GraduationCap,
    hasPhoto: true,
    photoUrl: '/images/team/sirin.jpg'
  }
];