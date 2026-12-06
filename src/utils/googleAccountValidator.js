const TYPO_SUGGESTIONS = {
  'gamil.com': 'gmail.com',
  'gmial.com': 'gmail.com',
  'gnail.com': 'gmail.com',
  'gmal.com': 'gmail.com',
  'gmai.com': 'gmail.com',
  'gmaill.com': 'gmail.com',
  'gmail.con': 'gmail.com',
  'gmail.co': 'gmail.com',
  'gmail.cm': 'gmail.com',
  'gogglemail.com': 'googlemail.com',
};

const NON_GOOGLE_DOMAINS = new Set([
  'yahoo.com',
  'yahoo.co.id',
  'ymail.com',
  'rocketmail.com',
  'outlook.com',
  'hotmail.com',
  'live.com',
  'msn.com',
  'icloud.com',
  'me.com',
  'mac.com',
  'proton.me',
  'protonmail.com',
  'aol.com',
  'mail.com',
  'zoho.com',
  'yandex.com',
  'yandex.ru',
  'gmx.com',
  'mailinator.com',
  'yopmail.com',
  'tempmail.com',
  'guerrillamail.com',
  '10minutemail.com',
  'trashmail.com',
  'example.com',
  'example.org',
  'test.com',
  'dummy.com',
]);

export function normalizeGoogleEmail(raw) {
  return String(raw || '').trim().toLowerCase();
}

/**
 * Strict synchronous validation for Google Account email syntax & domain rules.
 */
export function validateGoogleEmailFormat(rawEmail) {
  const email = normalizeGoogleEmail(rawEmail);
  if (!email) {
    return { ok: false, email: '', error: 'Email Akun Google wajib diisi.' };
  }
  if (/\s/.test(email)) {
    return { ok: false, email, error: 'Email tidak boleh mengandung spasi.' };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return {
      ok: false,
      email,
      error: 'Format email tidak valid. Contoh: nama.operator@gmail.com',
    };
  }

  const [local, domain] = email.split('@');

  if (TYPO_SUGGESTIONS[domain]) {
    return {
      ok: false,
      email,
      error: `Terdeteksi salah ketik "@${domain}". Apakah maksud Anda "@${TYPO_SUGGESTIONS[domain]}"?`,
    };
  }

  if (NON_GOOGLE_DOMAINS.has(domain)) {
    return {
      ok: false,
      email,
      error: `Domain "@${domain}" bukan Akun Google. Wajib memakai @gmail.com, @belajar.id, atau domain Google Workspace aktif.`,
    };
  }

  if (domain === 'gmail.com' || domain === 'googlemail.com') {
    const baseLocal = local.split('+')[0];
    if (
      !/^[a-z0-9.+]+$/.test(local) ||
      baseLocal.length < 3 ||
      baseLocal.startsWith('.') ||
      baseLocal.endsWith('.') ||
      /\.\./.test(baseLocal)
    ) {
      return {
        ok: false,
        email,
        error:
          'Username Gmail tidak valid (minimal 3 karakter huruf/angka, tanpa titik berurutan atau di awal/akhir).',
      };
    }
    return { ok: true, email, kind: 'gmail', domain };
  }

  if (/^[a-z0-9.-]+\.belajar\.id$/.test(domain)) {
    return { ok: true, email, kind: 'belajar_id', domain };
  }

  return { ok: true, email, kind: 'custom', domain };
}

/**
 * Full async verification: checks syntax/typo rules AND queries Google DNS-over-HTTPS
 * MX records for custom domains to ensure the domain actually runs on Google Workspace.
 */
export async function verifyGoogleAccountStrict(rawEmail) {
  const formatCheck = validateGoogleEmailFormat(rawEmail);
  if (!formatCheck.ok) {
    return formatCheck;
  }

  // Official Google & Kemdikbud Google Workspace domains
  if (formatCheck.kind === 'gmail' || formatCheck.kind === 'belajar_id') {
    return {
      ...formatCheck,
      mxVerified: true,
      badgeLabel:
        formatCheck.kind === 'belajar_id'
          ? 'Akun Google Belajar.id terverifikasi'
          : 'Akun Google (@gmail.com) valid',
    };
  }

  // Custom school domain: verify MX record points to Google mail servers
  try {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timeoutId = controller ? setTimeout(() => controller.abort(), 4500) : null;
    const res = await fetch(
      `https://dns.google/resolve?name=${encodeURIComponent(formatCheck.domain)}&type=MX`,
      { signal: controller?.signal }
    );
    if (timeoutId) clearTimeout(timeoutId);

    if (!res.ok) {
      return {
        ok: false,
        email: formatCheck.email,
        error:
          'Gagal memverifikasi server Google Workspace domain ini. Pastikan koneksi aktif atau gunakan @gmail.com / @belajar.id.',
      };
    }

    const json = await res.json();
    const answers = Array.isArray(json?.Answer) ? json.Answer : [];
    const hasGoogleMx = answers.some((ans) => {
      const mx = String(ans?.data || '').toLowerCase();
      return mx.includes('google.com') || mx.includes('googlemail.com');
    });

    if (!hasGoogleMx) {
      return {
        ok: false,
        email: formatCheck.email,
        error: `Domain "@${formatCheck.domain}" tidak terdaftar pada server Google Workspace. Wajib memakai Akun Google asli (@gmail.com, @belajar.id, atau domain Google Workspace).`,
      };
    }

    return {
      ...formatCheck,
      mxVerified: true,
      badgeLabel: `Domain Google Workspace (@${formatCheck.domain}) terverifikasi`,
    };
  } catch {
    return {
      ok: false,
      email: formatCheck.email,
      error:
        'Tidak dapat memverifikasi DNS Google Workspace untuk domain ini. Gunakan @gmail.com / @belajar.id atau pastikan jaringan aktif.',
    };
  }
}

/**
 * Computes a deterministic salted SHA-256 hex digest using Web Crypto API.
 */
export async function hashAccountPassword(rawEmail, plainPassword) {
  const email = normalizeGoogleEmail(rawEmail);
  const input = `school-linkhub-auth-v1:${email}:${String(plainPassword || '')}`;
  const encoded = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}
