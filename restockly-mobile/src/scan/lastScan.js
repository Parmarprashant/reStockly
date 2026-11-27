// A tiny note-pad that carries one scanned barcode from the camera screen back
// to the product form.
// Why: the camera and the form are two separate screens, and Expo Router has no
// built-in "send a value back" step, so the camera leaves the code here and the
// form picks it up the moment it comes back into view.

let lastScannedCode = '';

// The camera screen calls this with the code it just read.
export function setLastScan(code) {
  lastScannedCode = String(code || '');
}

// The form calls this when it comes back into view. Reading also clears the
// note, so the same code is never filled in twice.
export function takeLastScan() {
  const code = lastScannedCode;
  lastScannedCode = '';
  return code;
}
