const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

// Cookie settings. maxAge must match the token expiry (7 days, see auth.tokens.js).
const COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  maxAge: SEVEN_DAYS_MS,
};

export function createAuthController({ authService }) {
  const register = async (req, res) => {
    const { user, token } = await authService.register(req.body);
    res.cookie('token', token, COOKIE_OPTIONS);
    return res.status(201).json({ user });
  };

  const login = async (req, res) => {
    const { user, token } = await authService.login(req.body);
    res.cookie('token', token, COOKIE_OPTIONS);
    return res.status(200).json({ user });
  };

  return {
    register,
    login,
  };
}
