export const routes = {
  home: "/",
  files: "/files",
  signIn: "/sign-in",
  signUp: "/sign-up",
  shared: (token: string) => `/s/${token}`,
} as const;
