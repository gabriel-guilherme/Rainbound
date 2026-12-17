/*
 * Menus e painéis presos a um botão (menu da conta, notificações): caem um
 * pouco do botão ao abrir e sobem ao fechar (dentro de um AnimatePresence).
 * Sem escala, para não mexer na medida do useKeepInViewport.
 */
export const DROPDOWN_MOTION = {
  initial: { opacity: 0, y: -6 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -6 },
  transition: { duration: 0.16, ease: [0.2, 0.8, 0.2, 1] },
} as const;

export const DROPUP_MOTION = {
  ...DROPDOWN_MOTION,
  initial: { opacity: 0, y: 6 },
  exit: { opacity: 0, y: 6 },
} as const;
