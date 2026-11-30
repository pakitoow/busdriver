export const colors = {
  marine: "#0F2A4A",
  ambre: "#FFB81C",
  blanc: "#FFFFFF",
  fond: "#F3F5F8",
  texteSecondaire: "#5B6B82",
  bordure: "#E1E6ED",
  succes: "#1E7A4C",
  succesFond: "#E3F4EA",
  alerte: "#8A5A00",
  alerteFond: "#FFF1CC",
  danger: "#B42318",
  dangerFond: "#FDECEA",
};

export const radius = { sm: 12, md: 16, lg: 24, xl: 28 };

export const spacing = (n: number) => n * 8; // grille de 8 px

export const fonts = {
  medium: "PlusJakartaSans_500Medium",
  bold: "PlusJakartaSans_700Bold",
  extraBold: "PlusJakartaSans_800ExtraBold",
};

// Constantes pour les écrans Connexion et Localisation
export const COLORS = {
  marine: "#0F2A4A",
  ambre: "#FFB81C",
  ambreClair: "#FFF6DC",
  blanc: "#FFFFFF",
  fond: "#F3F5F8",
  grisTexte: "#5B6B82",
  bordure: "#E1E6ED",
} as const;

export const METRICS = {
  margin: 20,
  radiusInput: 12,
  radiusButton: 16,
  radiusCard: 28,
  buttonHeight: 54,
  minTouch: 44,
} as const;
