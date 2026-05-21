let loginCaptchaValue = "X7K9P";
let regCaptchaValue = "A3F8D";

let require2FA = false;
let pendingLoginData = null;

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

function generateCaptcha() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ0123456789";
  let captcha = "";
  for (let i = 0; i < 5; i++) {
    captcha += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return captcha;
}

function refreshCaptcha(type) {
  if (type === "login") {
    loginCaptchaValue = generateCaptcha();
    document.getElementById("loginCaptchaCode").textContent = loginCaptchaValue;
    document.getElementById("loginCaptchaInput").value = "";
  } else {
    regCaptchaValue = generateCaptcha();
    document.getElementById("regCaptchaCode").textContent = regCaptchaValue;
    document.getElementById("regCaptchaInput").value = "";
  }
}

function validateCaptcha(type, inputValue) {
  const expected = type === "login" ? loginCaptchaValue : regCaptchaValue;
  return inputValue.toUpperCase() === expected;
}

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

function socialLogin(provider) {
  showToast(
    `🔐 ${provider.charAt(0).toUpperCase() + provider.slice(1)} login demo - Would redirect to OAuth`,
    "info",
  );
}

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

function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

document
  .getElementById("registerFormElement")
  .addEventListener("submit", function (e) {
    e.preventDefault();
    clearAllErrors();

    const name = document.getElementById("regName").value.trim();
    const email = document.getElementById("regEmail").value.trim();
    const password = document.getElementById("regPassword").value;
    const confirmPassword = document.getElementById("regConfirmPassword").value;
    const captchaInput = document.getElementById("regCaptchaInput").value;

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

    if (!validateCaptcha("reg", captchaInput)) {
      document.getElementById("regCaptchaError").textContent =
        "Invalid CAPTCHA code";
      document.getElementById("regCaptchaError").classList.add("show");
      isValid = false;
    }

    if (isValid) {
      showToast("✅ Registration successful! Please login.", "success");
      setTimeout(() => switchForm("login"), 2000);
      document.getElementById("regName").value = "";
      document.getElementById("regEmail").value = "";
      document.getElementById("regPassword").value = "";
      document.getElementById("regConfirmPassword").value = "";
      refreshCaptcha("reg");
      checkPasswordStrength();
    }
  });

document
  .getElementById("loginFormElement")
  .addEventListener("submit", function (e) {
    e.preventDefault();
    clearAllErrors();

    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;
    const captchaInput = document.getElementById("loginCaptchaInput").value;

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

    if (!validateCaptcha("login", captchaInput)) {
      document.getElementById("loginCaptchaError").textContent =
        "Invalid CAPTCHA code";
      document.getElementById("loginCaptchaError").classList.add("show");
      isValid = false;
    }

    if (isValid) {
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
        document.getElementById("loginCaptchaInput").value = "";
        refreshCaptcha("login");
      }
    }
  });

function verify2FA() {
  const code = getOTPCode();
  if (code === "123456") {
    showToast("✅ 2FA verified! Login successful!", "success");
    document.getElementById("twofaSection").classList.remove("show");
    document.getElementById("loginEmail").value = "";
    document.getElementById("loginPassword").value = "";
    document.getElementById("loginCaptchaInput").value = "";
    document
      .querySelectorAll(".otp-input")
      .forEach((input) => (input.value = ""));
    refreshCaptcha("login");
    require2FA = false;
  } else {
    document.getElementById("otpError").textContent =
      "Invalid 2FA code. Use 123456 for demo";
    document.getElementById("otpError").classList.add("show");
  }
}

document.querySelectorAll(".otp-input").forEach((input, idx) => {
  input.addEventListener("keyup", function (e) {
    if (idx === 5 && this.value.length === 1) {
      verify2FA();
    }
  });
});

refreshCaptcha("login");
refreshCaptcha("reg");

console.log("✅ Complete authentication system loaded - Compact version!");
