document.addEventListener('DOMContentLoaded', function() {
    const form = document.getElementById('imageUploadForm');
    const resultsSection = document.getElementById('resultsSection');
    const resultImage = document.getElementById('resultImage');
    const diseaseName = document.getElementById('diseaseName');
    const confidence = document.getElementById('confidence');
    const treatmentInfo = document.getElementById('treatmentInfo');
    const downloadReport = document.getElementById('downloadReport');

    form.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const formData = new FormData(form);
        
        try {
            const response = await fetch('/process-image', {
                method: 'POST',
                body: formData
            });

            if (!response.ok) {
                throw new Error('Network response was not ok');
            }

            const data = await response.json();
            
            if (data.status === 'success') {
                // Update the UI with results
                resultImage.src = data.processed_image;
                diseaseName.textContent = data.disease;
                confidence.textContent = (data.confidence * 100).toFixed(2);
                treatmentInfo.textContent = data.treatment;
                
                // Show results section
                resultsSection.style.display = 'block';
                
                // Scroll to results
                resultsSection.scrollIntoView({ behavior: 'smooth' });
            } else {
                alert('Error: ' + data.message);
            }
        } catch (error) {
            console.error('Error:', error);
            alert('Error processing image: ' + error.message);
        }
    });

    // Handle report download
    downloadReport.addEventListener('click', function() {
        const reportContent = {
            disease: diseaseName.textContent,
            confidence: confidence.textContent,
            treatment: treatmentInfo.textContent,
            timestamp: new Date().toLocaleString()
        };

        // Create CSV content
        const csvContent = [
            ['Disease Detection Report'],
            ['Generated on:', reportContent.timestamp],
            [''],
            ['Disease:', reportContent.disease],
            ['Confidence:', reportContent.confidence + '%'],
            [''],
            ['Recommended Treatment:'],
            [reportContent.treatment]
        ].map(row => row.join(',')).join('\n');

        // Create and trigger download
        const blob = new Blob([csvContent], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'disease_detection_report.csv';
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
    });
});