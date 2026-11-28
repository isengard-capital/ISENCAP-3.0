/* ──────────────────────────────────────────────────────────────────────────
   Investor portal wording — identical to the current site's file.
   Edit the words here, never in the components.
   ────────────────────────────────────────────────────────────────────────── */

export const portal = {
  // header / menu buttons
  openCta: 'Factsheets',
  logoutCta: 'Log out',
  loggingOut: 'Signing out…',

  // the portal itself
  eyebrow: 'Investor portal',
  title: 'Monthly *factsheets*',
  intro:
    'Your monthly factsheets for the Isengard SMIDCap Opportunities Fund. Open one to read it, or download a copy for your records.',
  close: 'Back to the website',
  signedInAs: 'Signed in as',

  // tabs (administrator only)
  tabs: {
    factsheets: 'Factsheets',
    users: 'Investor accounts',
  },

  // factsheet list
  list: {
    loading: 'Loading your factsheets…',
    empty: 'No factsheets have been published yet.',
    emptyHint: 'When a monthly factsheet is published it will appear here.',
    emptyAdmin: 'No factsheets yet — upload the first one above.',
    view: 'Open',
    opening: 'Opening…',
    download: 'Download',
    downloading: 'Saving…',
    latest: 'Latest',
    draft: 'Not published',
    downloads: 'downloads',
    retry: 'Try again',
  },

  // the signed-in panel that replaces the login form
  signedIn: {
    eyebrow: 'Private access',
    title: 'You are signed in',
    body: 'Your monthly factsheets are ready to view and download.',
    adminBody: 'You have administrator access: manage investor accounts and publish monthly factsheets.',
    open: 'Open factsheets',
    manage: 'Open admin console',
    logout: 'Log out',
  },

  /* ── "Are you sure?" dialogs ─────────────────────────────────────────── */
  confirm: {
    logout: {
      title: 'Log out?',
      body: 'You will need your email address and password to sign in again.',
      confirmLabel: 'Log out',
      cancelLabel: 'Cancel',
    },
    deleteFactsheet: {
      title: 'Delete this factsheet?',
      body: 'The PDF will be removed from the server as well. This cannot be undone.',
      confirmLabel: 'Delete',
      cancelLabel: 'Keep it',
    },
    removeUser: {
      title: 'Remove this account?',
      body: 'They will no longer be able to sign in, and the account cannot be restored. To block someone temporarily, disable them instead.',
      confirmLabel: 'Remove',
      cancelLabel: 'Cancel',
    },
  },

  // session notices
  session: {
    expired: 'Your session has ended. Please sign in again.',
    disabled: 'This account has been disabled. Please contact us if you believe this is an error.',
    remaining: 'Signed in for',
  },

  /* ── Administrator ─────────────────────────────────────────────────── */
  admin: {
    eyebrow: 'Administration',
    title: 'Admin *console*',
    intro: 'Create and disable investor accounts, and publish the monthly factsheet.',

    // upload / edit factsheet form
    upload: {
      title: 'Publish a factsheet',
      editTitle: 'Edit factsheet',
      month: 'Month',
      year: 'Year',
      monthHint: 'The month this factsheet covers',
      yearHint: 'Opens on this year — type another if you need it',
      notes: 'Note for investors',
      notesPlaceholder: 'Optional — one line shown beneath the factsheet',
      file: 'Factsheet PDF',
      filePick: 'Drag a PDF here, or click to choose',
      fileDropping: 'Drop to attach',
      fileReplace: 'Replace the PDF',
      fileKeep: 'Drop a new PDF to replace it, or leave this alone to keep the current file',
      fileHint: 'PDF only, up to 25 MB',
      fileRemove: 'Remove the chosen file',
      fileNotPdf: 'is not a PDF. Factsheets must be PDF files.',
      fileOne: 'One at a time — drop a single PDF.',
      publish: 'Publish to investors',
      publishHint: 'Turn this off to save it without investors seeing it yet.',
      submit: 'Publish factsheet',
      submitEdit: 'Save changes',
      submitting: 'Uploading…',
      cancel: 'Cancel',
    },

    // manage list
    manage: {
      edit: 'Edit',
      delete: 'Delete',
      publishNow: 'Publish',
      unpublish: 'Unpublish',
      confirmDelete: 'Delete this factsheet? The PDF will be removed as well. This cannot be undone.',
    },

    // accounts
    users: {
      title: 'Investor accounts',
      createTitle: 'Create an account',
      name: 'Full name',
      namePlaceholder: 'Jane Investor',
      email: 'Email address',
      emailPlaceholder: 'name@company.com',
      company: 'Company',
      companyPlaceholder: 'Optional',
      password: 'Password',
      passwordPlaceholder: '6–10 characters',
      passwordRule: 'Between 6 and 10 characters, no spaces.',
      role: 'Access',
      roleInvestor: 'Investor — view and download factsheets',
      roleAdmin: 'Administrator — full control',
      create: 'Create account',
      creating: 'Creating…',
      generate: 'Suggest a password',
      copy: 'Copy',
      copied: 'Copied',
      search: 'Search by name, email or company',
      disable: 'Disable',
      enable: 'Enable',
      resetPassword: 'Set a new password',
      remove: 'Remove',
      confirmRemove: 'Remove this account? They will no longer be able to sign in. This cannot be undone.',
      newPasswordPrompt: 'New password (6–10 characters)',
      never: 'Never signed in',
      lastLogin: 'Last signed in',
      primaryAdmin: 'Primary administrator',
      statusActive: 'Active',
      statusDisabled: 'Disabled',
      empty: 'No accounts match that search.',
      countsLabel: 'accounts',
    },
  },
};

export default portal;
