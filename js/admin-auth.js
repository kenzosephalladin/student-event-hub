
import { supabase } from './supabase.js';

const adminLoginForm = document.getElementById('adminLoginForm');

if (adminLoginForm) {

    adminLoginForm.addEventListener('submit', async (e) => {

        e.preventDefault();

        const email = document.getElementById('adminEmail')
            .value.trim().toLowerCase();

        const password = document.getElementById('adminPassword').value;

        const message = document.getElementById('adminLoginMessage');
        const button = document.getElementById('adminLoginButton');

        button.disabled = true;
        button.textContent = 'Verifying Admin...';

        try {

            const { data, error } =
                await supabase.auth.signInWithPassword({
                    email,
                    password
                });

            if (error) throw error;

            const { data: profile, error: profileError } =
                await supabase
                    .from('profiles')
                    .select('role')
                    .eq('id', data.user.id)
                    .single();

            if (profileError) throw profileError;

            if (profile.role !== 'admin') {

                await supabase.auth.signOut();

                throw new Error(
                    'Access denied. Admin account only.'
                );

            }

            message.textContent = 'Admin login successful!';
            message.className = 'form-message success';

            window.location.href = 'admin-dashboard.html';

        } catch (error) {

            message.textContent = error.message;
            message.className = 'form-message error';

            button.disabled = false;
            button.textContent = 'Sign In as Admin';

        }

    });

}
