/* ESports registration: progress bars while filling in, then the form
   is sent to the club's Google Apps Script. The page never reloads. */

const registrationForm = document.getElementById('registrationForm');
const registrationMessage = document.getElementById('registrationMessage');

// Fill the Name / Email / Game bars as each one becomes valid. When all
// three are, the form gets .is-ready and the bars turn into the neon gradient.
function updateReadySteps() {
    const steps = {
        username: registrationForm.elements.username.value.trim() !== '',
        email: registrationForm.elements.email.validity.valid,
        game: registrationForm.querySelector('input[name="game"]:checked') !== null
    };
    for (const [name, done] of Object.entries(steps)) {
        registrationForm.querySelector(`[data-step="${name}"]`).classList.toggle('is-done', done);
    }
    registrationForm.classList.toggle('is-ready', Object.values(steps).every(Boolean));
}

function showMessage(text, state) {
    registrationMessage.textContent = text;
    registrationMessage.className = state; // pending, success or error (colours in the CSS)
}

async function submitRegistration(event) {
    event.preventDefault();
    const button = registrationForm.querySelector('[type="submit"]');
    button.disabled = true;
    showMessage('Submitting registration…', 'pending');

    try {
        const response = await fetch(registrationForm.action, {
            method: 'POST',
            body: new URLSearchParams(new FormData(registrationForm))
        });
        const result = await response.text();
        // The Apps Script answers with this exact sentence when it saved the row
        if (!response.ok || !result.startsWith('Registration successful!')) {
            throw new Error('Registration could not be confirmed.');
        }
        showMessage('Registration successful! GG, see you in game!', 'success');
        registrationForm.reset();
    } catch (error) {
        showMessage('Registration could not be confirmed. Please contact the Gaming Club.', 'error');
        console.error(error);
    } finally {
        button.disabled = false;
    }
}

export function initRegistration() {
    registrationForm.addEventListener('input', updateReadySteps);
    registrationForm.addEventListener('change', updateReadySteps);
    // reset() clears the fields first, so check again right after it
    registrationForm.addEventListener('reset', () => setTimeout(updateReadySteps));
    registrationForm.addEventListener('submit', submitRegistration);
}
