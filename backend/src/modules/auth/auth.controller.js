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

  const demo = async (req, res) => {
    const { user, token } = await authService.demo();
    res.cookie('token', token, COOKIE_OPTIONS);
    return res.status(200).json({ user });
  };

  // authenticate already checked the cookie and left { id, role } in req.user.
  const me = async (req, res) => {
    const user = await authService.getCurrentUser(req.user.id);
    return res.json({ user });
  };

  // Clears the cookie. The options must match the ones used to create it.
  const logout = async (req, res) => {
    res.clearCookie('token', COOKIE_OPTIONS);
    return res.status(204).end();
  };

  return {
    register,
    login,
    demo,
    me,
    logout,
  };
}
