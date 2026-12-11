
import { supabase } from './supabase.js';



const registerForm = document.getElementById('registerForm');

if (registerForm) {

    registerForm.addEventListener('submit', async (e) => {

        e.preventDefault();

        const fullName = document.getElementById('fullName').value.trim();
        const studentId = document.getElementById('studentId').value.trim();
        const email = document.getElementById('email').value.trim().toLowerCase();
        const department = document.getElementById('department').value;
        const password = document.getElementById('password').value;
        const confirmPassword = document.getElementById('confirmPassword').value;

        const registerMessage = document.getElementById('registerMessage');
        const registerButton = document.getElementById('registerButton');

       
        if (!email.endsWith('@sjp2cd.edu.ph')) {
            registerMessage.textContent =
                'Please use your official school email.';
            registerMessage.className = 'form-message error';
            return;
        }

        if (!department) {
            registerMessage.textContent =
                'Please select your department.';
            registerMessage.className = 'form-message error';
            return;
        }

        if (password.length < 8) {
            registerMessage.textContent =
                'Password must be at least 8 characters.';
            registerMessage.className = 'form-message error';
            return;
        }

        if (password !== confirmPassword) {
            registerMessage.textContent =
                'Passwords do not match.';
            registerMessage.className = 'form-message error';
            return;
        }

        registerButton.disabled = true;
        registerButton.textContent = 'Creating Account...';

        try {

            const { error } = await supabase.auth.signUp({

                email,
                password,

                options: {
                    data: {
                        full_name: fullName,
                        student_id: studentId,
                        department_id: department
                    },

                    emailRedirectTo:
                        window.location.origin + '/index.html'
                }

            });

            if (error) throw error;

            registerMessage.textContent =
                'Registration successful! Check your school email for verification.';

            registerMessage.className = 'form-message success';

            registerForm.reset();

        } catch (error) {

            registerMessage.textContent = error.message;
            registerMessage.className = 'form-message error';

        } finally {

            registerButton.disabled = false;
            registerButton.textContent = 'Create Account';

        }

    });

}




const loginForm = document.getElementById('loginForm');

if (loginForm) {

    loginForm.addEventListener('submit', async (e) => {

        e.preventDefault();

        const email = document.getElementById('email').value.trim().toLowerCase();
        const password = document.getElementById('password').value;

        const loginMessage = document.getElementById('loginMessage');
        const loginButton = document.getElementById('loginButton');

        if (!email.endsWith('@sjp2cd.edu.ph')) {

            loginMessage.textContent =
                'Please use your official school email.';

            loginMessage.className = 'form-message error';
            return;

        }

        loginButton.disabled = true;
        loginButton.textContent = 'Signing In...';

        try {

            const { data, error } =
                await supabase.auth.signInWithPassword({
                    email,
                    password
                });

            if (error) throw error;

            if (data.user) {

                loginMessage.textContent =
                    'Login successful! Redirecting...';

                loginMessage.className = 'form-message success';

                window.location.href = 'student-dashboard.html';

            }

        } catch (error) {

            loginMessage.textContent = error.message;
            loginMessage.className = 'form-message error';

            loginButton.disabled = false;
            loginButton.textContent = 'Sign In';

        }

    });

}
