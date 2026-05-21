// ============ MODERN BEHAVIORAL CAPTCHA ============
// Tracks human behavior - mouse movements, timing, interactions
class BehavioralCaptcha {
  constructor(containerId, scoreInputId, statusId, messageId) {
    this.containerId = containerId;
    this.scoreInputId = scoreInputId;
    this.statusId = statusId;
    this.messageId = messageId;
    this.startTime = Date.now();
    this.mouseMovements = [];
    this.clicks = 0;
    this.keyPresses = 0;
    this.focusEvents = 0;
    this.scrollEvents = 0;
    this.verified = false;
    this.score = 0;
    this.interval = null;

    this.initTracking();
    this.startAnalysis();
  }

  initTracking() {
    // Track mouse movements
    document.addEventListener("mousemove", (e) => {
      this.mouseMovements.push({
        x: e.clientX,
        y: e.clientY,
        time: Date.now(),
      });
      // Limit array size
      if (this.mouseMovements.length > 500) {
        this.mouseMovements.shift();
      }
    });

    // Track clicks
    document.addEventListener("click", () => {
      this.clicks++;
    });

    // Track keypresses
    document.addEventListener("keydown", () => {
      this.keyPresses++;
    });

    // Track focus events (user interacting with inputs)
    document.querySelectorAll("input").forEach((input) => {
      input.addEventListener("focus", () => {
        this.focusEvents++;
      });
    });

    // Track scroll events
    window.addEventListener("scroll", () => {
      this.scrollEvents++;
    });
  }

  calculateScore() {
    const timeSpent = Date.now() - this.startTime;
    const mouseComplexity = this.mouseMovements.length;

    // Calculate unique mouse path complexity
    let uniquePositions = 0;
    let lastX = null,
      lastY = null;
    for (let move of this.mouseMovements) {
      if (move.x !== lastX || move.y !== lastY) {
        uniquePositions++;
        lastX = move.x;
        lastY = move.y;
      }
    }

    let score = 0;

    // Time spent on page (humans take time)
    if (timeSpent > 5000) score += 0.25;
    else if (timeSpent > 3000) score += 0.2;
    else if (timeSpent > 1000) score += 0.1;

    // Mouse movement complexity (bots have straight lines)
    if (mouseComplexity > 30) score += 0.25;
    else if (mouseComplexity > 15) score += 0.2;
    else if (mouseComplexity > 5) score += 0.1;

    // Unique mouse positions (human movement is organic)
    if (uniquePositions > 20) score += 0.2;
    else if (uniquePositions > 10) score += 0.15;

    // User interactions
    if (this.clicks > 0) score += 0.1;
    if (this.keyPresses > 3) score += 0.1;
    if (this.focusEvents > 0) score += 0.1;

    return Math.min(score, 1.0);
  }

  startAnalysis() {
    // Analyze every 2 seconds
    this.interval = setInterval(() => {
      this.score = this.calculateScore();
      const scoreInput = document.getElementById(this.scoreInputId);
      if (scoreInput) scoreInput.value = this.score;

      const statusElement = document.getElementById(this.statusId);
      const messageElement = document.getElementById(this.messageId);

      if (this.score >= 0.6 && !this.verified) {
        this.verified = true;
        if (statusElement) {
          statusElement.classList.add("verified");
          statusElement.innerHTML =
            '<i class="fa-solid fa-check-circle"></i> <span>Human verified ✓</span>';
        }
        if (messageElement) messageElement.textContent = "Human verified ✓";
        showToast("✓ Human verification passed", "success");
        this.stopAnalysis();
      } else if (this.score < 0.3 && this.score > 0) {
        if (statusElement) {
          statusElement.classList.add("failed");
          statusElement.innerHTML =
            '<i class="fa-solid fa-triangle-exclamation"></i> <span>Bot-like behavior detected</span>';
        }
        if (messageElement)
          messageElement.textContent = "Please interact naturally";
      } else if (!this.verified && this.score >= 0.3) {
        if (statusElement) {
          statusElement.classList.remove("failed");
          statusElement.innerHTML =
            '<i class="fa-solid fa-spinner fa-pulse"></i> <span>Analyzing behavior...</span>';
        }
        if (messageElement)
          messageElement.textContent = "Verifying you're human...";
      }

      // Update badge color based on score
      const container = document.getElementById(this.containerId);
      if (container) {
        const badge = container.querySelector(".captcha-badge");
        if (badge) {
          if (this.score >= 0.6) {
            badge.style.color = "#4caf50";
          } else if (this.score >= 0.3) {
            badge.style.color = "#ffaa44";
          } else {
            badge.style.color = "rgba(255, 255, 255, 0.5)";
          }
        }
      }
    }, 2000);
  }

  stopAnalysis() {
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }
  }

  isVerified() {
    return this.verified && this.score >= 0.6;
  }

  getScore() {
    return this.score;
  }
}

// Global CAPTCHA instances
let loginCaptcha = null;
let registerCaptcha = null;

// Store values
let require2FA = false;
let pendingLoginData = null;

// Switch between login and register
function switchForm(type) {
  const loginForm = document.getElementById("loginForm");
  const registerForm = document.getElementById("registerForm");
  const title = document.getElementById("formTitle");
  const buttons = document.querySelectorAll(".toggle-btn");

  if (type === "login") {
    loginForm.classList.add("active");
    registerForm.classList.remove("active");
    title.textContent = "Welcome Back";
    buttons[0].classList.add("active");
    buttons[1].classList.remove("active");
    document.getElementById("twofaSection").classList.remove("show");
    require2FA = false;
  } else {
    loginForm.classList.remove("active");
    registerForm.classList.add("active");
    title.textContent = "Create Account";
    buttons[0].classList.remove("active");
    buttons[1].classList.add("active");
  }
  clearAllErrors();
}

// Toggle password visibility
function togglePassword(inputId, iconElement) {
  const input = document.getElementById(inputId);
  if (input.type === "password") {
    input.type = "text";
    iconElement.classList.remove("fa-eye-slash");
    iconElement.classList.add("fa-eye");
  } else {
    input.type = "password";
    iconElement.classList.remove("fa-eye");
    iconElement.classList.add("fa-eye-slash");
  }
}

// Password strength checker
function checkPasswordStrength() {
  const password = document.getElementById("regPassword").value;
  const fill = document.getElementById("strengthFill");
  const text = document.getElementById("strengthText");

  let strength = 0;
  let color = "#ff4444";
  let message = "Very Weak";

  if (password.length >= 6) strength++;
  if (password.length >= 10) strength++;
  if (password.match(/[a-z]/) && password.match(/[A-Z]/)) strength++;
  if (password.match(/[0-9]/)) strength++;
  if (password.match(/[^a-zA-Z0-9]/)) strength++;

  if (strength === 0) {
    message = "Enter a password";
    color = "#ddd";
    strength = 0;
  } else if (strength <= 2) {
    message = "Weak";
    color = "#ff4444";
    strength = 25;
  } else if (strength === 3) {
    message = "Fair";
    color = "#ffaa44";
    strength = 50;
  } else if (strength === 4) {
    message = "Good";
    color = "#44ff44";
    strength = 75;
  } else {
    message = "Strong!";
    color = "#00cc00";
    strength = 100;
  }

  fill.style.width = strength + "%";
  fill.style.backgroundColor = color;
  text.textContent = message;
  text.style.color = color;
}

// Social login simulation
function socialLogin(provider) {
  showToast(
    `🔐 ${provider.charAt(0).toUpperCase() + provider.slice(1)} login demo - Would redirect to OAuth`,
    "info",
  );
}

// Show toast message
function showToast(message, type = "error") {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.className = `toast ${type} show`;
  setTimeout(() => {
    toast.classList.remove("show");
  }, 3000);
}

function clearAllErrors() {
  document
    .querySelectorAll(".error-msg")
    .forEach((el) => el.classList.remove("show"));
}

// Email validation
function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// OTP input handling
document.querySelectorAll(".otp-input").forEach((input, index) => {
  input.addEventListener("input", function (e) {
    if (this.value.length === 1 && index < 5) {
      document
        .querySelector(`.otp-input[data-otp-index="${index + 1}"]`)
        .focus();
    }
  });
});

function getOTPCode() {
  let code = "";
  document.querySelectorAll(".otp-input").forEach((input) => {
    code += input.value;
  });
  return code;
}

// REGISTER FORM HANDLER
document
  .getElementById("registerFormElement")
  .addEventListener("submit", function (e) {
    e.preventDefault();
    clearAllErrors();

    const name = document.getElementById("regName").value.trim();
    const email = document.getElementById("regEmail").value.trim();
    const password = document.getElementById("regPassword").value;
    const confirmPassword = document.getElementById("regConfirmPassword").value;

    let isValid = true;

    if (!name) {
      document.getElementById("regNameError").textContent =
        "Full name is required";
      document.getElementById("regNameError").classList.add("show");
      isValid = false;
    }

    if (!email || !validateEmail(email)) {
      document.getElementById("regEmailError").textContent =
        "Valid email is required";
      document.getElementById("regEmailError").classList.add("show");
      isValid = false;
    }

    if (password.length < 6) {
      document.getElementById("regPasswordError").textContent =
        "Password must be at least 6 characters";
      document.getElementById("regPasswordError").classList.add("show");
      isValid = false;
    }

    if (password !== confirmPassword) {
      document.getElementById("regConfirmError").textContent =
        "Passwords do not match";
      document.getElementById("regConfirmError").classList.add("show");
      isValid = false;
    }

    // Check behavioral CAPTCHA
    if (!registerCaptcha || !registerCaptcha.isVerified()) {
      showToast("⚠️ Please wait - verifying you are human...", "error");
      isValid = false;
    }

    if (isValid) {
      showToast("✅ Registration successful! Please login.", "success");
      setTimeout(() => switchForm("login"), 2000);
      document.getElementById("regName").value = "";
      document.getElementById("regEmail").value = "";
      document.getElementById("regPassword").value = "";
      document.getElementById("regConfirmPassword").value = "";
      checkPasswordStrength();
    }
  });

// LOGIN FORM HANDLER
document
  .getElementById("loginFormElement")
  .addEventListener("submit", function (e) {
    e.preventDefault();
    clearAllErrors();

    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;

    let isValid = true;

    if (!email || !validateEmail(email)) {
      document.getElementById("loginEmailError").textContent =
        "Valid email is required";
      document.getElementById("loginEmailError").classList.add("show");
      isValid = false;
    }

    if (!password) {
      document.getElementById("loginPasswordError").textContent =
        "Password is required";
      document.getElementById("loginPasswordError").classList.add("show");
      isValid = false;
    }

    // Check behavioral CAPTCHA
    if (!loginCaptcha || !loginCaptcha.isVerified()) {
      showToast("⚠️ Please wait - verifying you are human...", "error");
      isValid = false;
    }

    if (isValid) {
      // Demo: Simulate 2FA requirement for specific email
      if (email === "demo@example.com") {
        require2FA = true;
        pendingLoginData = { email, password };
        document.getElementById("twofaSection").classList.add("show");
        showToast(
          "📱 Two-factor authentication required. Enter the code: 123456",
          "info",
        );
      } else {
        showToast("✅ Login successful! Redirecting...", "success");
        document.getElementById("loginEmail").value = "";
        document.getElementById("loginPassword").value = "";
      }
    }
  });

// Verify 2FA code
function verify2FA() {
  const code = getOTPCode();
  if (code === "123456") {
    showToast("✅ 2FA verified! Login successful!", "success");
    document.getElementById("twofaSection").classList.remove("show");
    document.getElementById("loginEmail").value = "";
    document.getElementById("loginPassword").value = "";
    document
      .querySelectorAll(".otp-input")
      .forEach((input) => (input.value = ""));
    require2FA = false;
  } else {
    document.getElementById("otpError").textContent =
      "Invalid 2FA code. Use 123456 for demo";
    document.getElementById("otpError").classList.add("show");
  }
}

// Auto-focus OTP fields and add verification trigger
document.querySelectorAll(".otp-input").forEach((input, idx) => {
  input.addEventListener("keyup", function (e) {
    if (idx === 5 && this.value.length === 1) {
      verify2FA();
    }
  });
});

// Initialize Behavioral CAPTCHAs when page loads
document.addEventListener("DOMContentLoaded", function () {
  loginCaptcha = new BehavioralCaptcha(
    "captchaContainer",
    "captchaScore",
    "captchaStatus",
    "captchaMessage",
  );
  registerCaptcha = new BehavioralCaptcha(
    "regCaptchaContainer",
    "regCaptchaScore",
    "regCaptchaStatus",
    "regCaptchaMessage",
  );
  console.log(
    "✅ Modern Behavioral CAPTCHA active - tracking human interactions",
  );
});
