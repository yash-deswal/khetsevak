document.addEventListener('DOMContentLoaded', function() {
    const contactForm = document.getElementById('contactForm');
    const feedbackForm = document.getElementById('feedbackForm');
    const stars = document.querySelectorAll('.star');
    let rating = 0;
    
    // Star rating functionality
    stars.forEach(star => {
        star.addEventListener('click', function() {
            rating = parseInt(this.getAttribute('data-value'));
            
            // Update star display
            stars.forEach((s, index) => {
                if (index < rating) {
                    s.classList.add('text-warning');
                } else {
                    s.classList.remove('text-warning');
                }
            });
        });
    });
    
    contactForm.addEventListener('submit', function(e) {
        e.preventDefault();
        
        const formData = {
            name: document.getElementById('name').value,
            email: document.getElementById('email').value,
            message: document.getElementById('message').value
        };
        
        // In a real app, you would send this to your server
        console.log('Contact form submitted:', formData);
        
        alert('Thank you for your message! We will get back to you soon.');
        contactForm.reset();
    });
    
    feedbackForm.addEventListener('submit', function(e) {
        e.preventDefault();
        
        const feedbackData = {
            rating: rating,
            feedback: document.getElementById('feedbackText').value
        };
        
        // In a real app, you would send this to your server
        console.log('Feedback submitted:', feedbackData);
        
        alert('Thank you for your feedback!');
        feedbackForm.reset();
        
        // Reset stars
        stars.forEach(star => star.classList.remove('text-warning'));
        rating = 0;
        
        // Close modal
        bootstrap.Modal.getInstance(document.getElementById('feedbackModal')).hide();
    });
});