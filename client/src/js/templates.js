// Not bad for small scale シ

const templates = {
  POST_EDITOR: () => `
<input id="post-editor-title" type="text" placeholder="Enter post title...">
<textarea id="post-editor-content" placeholder="Enter post content..."></textarea>
`,

  POST_COMMENTS: () => `
<div id="comments-container" class="scroll-container"></div>
<div class="center">
  <button id="comments-prev-btn" disabled><i class="fas fa-caret-left"></i></button>
  <button id="comments-next-btn"><i class="fas fa-caret-right"></i></button>
</div>`,

  USER_LOGIN: () => `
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

  USER_SIGNUP: () => `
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

  USER_PROFILE: (state) => `
<div class="card center">
    <p class="truncate">
        <b>Profile:</b>
        <a href="${state.profileLink}" target="_blank">${state.profileLink}</a>
    </p>

    <i id="copy-profile-link" role="button" tabindex="0" class="fas fa-copy icon-helper"></i>
</div>

<div id="user-posts-container" class="scroll-container">
  <button id="profile-load-posts-btn" class="w-full">
    <i class="fas fa-download"></i>
    Load posts
  </button>
</div>

<div class="center" style="margin-top: 10px">
  <button id="profile-posts-prev-btn" disabled>
    <i class="fas fa-caret-left"></i>
  </button>
  <button id="profile-posts-next-btn">
    <i class="fas fa-caret-right"></i>
  </button>
</div>
`
}

export default templates;