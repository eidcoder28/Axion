const templates = {
  postEditor: () => `
<input id="post-editor-title" type="text" placeholder="Enter post title...">
<textarea id="post-editor-content" placeholder="Enter post content..."></textarea>
`,

  userLogin: () => `
<div class="auth-modal">
    <div class="auth-modal-inputs">
        <input type="text" id="login-username" placeholder="Username">
        <input type="password" id="login-password" placeholder="Password">
    </div>
    <p class="auth-text">
        Need an account? 
        <span class="auth-link" role="button" tabindex="0" data-target="signup">Signup</span>
    </p>
</div>
`,

  userSignup: () => `
<div class="auth-modal">
    <div class="auth-modal-inputs">
        <input type="text" id="signup-username" placeholder="Username">
        <input type="password" id="signup-password" placeholder="Password">
        <input type="email" id="signup-email" placeholder="Email">
    </div>
    <p class="auth-text">
        Already have an account? 
        <span class="auth-link" role="button" tabindex="0" data-target="login">Login</span>
    </p>
</div>
`,

  appHeader: () => `
<header>
  <a href="/" class="logo">Axion</a>
  <div class="center">
    <i class="fas fa-user-plus icon" id="signup-btn" role="button" tabindex="0"></i>
    <div id="auth-buttons">
      <a href="/profile">
        <i class="fas fa-user icon"></i>
      </a>
      <i class="fas fa-plus icon" id="create-post-btn" role="button" tabindex="0"></i>
      <i class="fas fa-sign-out icon" id="signout-btn" role="button" tabindex="0"></i>
    </div>
  </div>
</header>
`,

  appFooter: () => `
<footer>
  <p>&copy; 2026 Axion</p>
</footer>
`
}

export default templates;