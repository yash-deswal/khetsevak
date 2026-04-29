document.addEventListener('DOMContentLoaded', function() {
    const form = document.getElementById('videoUploadForm');
    const uploadSection = document.getElementById('uploadSection');
    const droneSection = document.getElementById('droneSection');
    const videoPlayer = document.getElementById('videoPlayer');
    const videoCanvas = document.getElementById('videoCanvas');
    const noVideoPlaceholder = document.getElementById('noVideoPlaceholder');
    const processedVideo = document.getElementById('processedVideo');
    const processedVideoSource = document.getElementById('processedVideoSource');
    const resultSection = document.getElementById('result');
    const detectionResults = document.getElementById('detectionResults');
    const resultsBody = document.getElementById('resultsBody');
    const stopDetectionBtn = document.getElementById('stopDetection');
    const exportResultsBtn = document.getElementById('exportResults');

    // Handle video source selection
    document.querySelectorAll('input[name="videoSource"]').forEach(radio => {
        radio.addEventListener('change', function() {
            if (this.value === 'upload') {
                uploadSection.style.display = 'block';
                droneSection.style.display = 'none';
            } else {
                uploadSection.style.display = 'none';
                droneSection.style.display = 'block';
            }
        });
    });

    // Handle form submission
    form.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const submitBtn = form.querySelector('button[type="submit"]');
        const originalBtnText = submitBtn.textContent;
        
        try {
            // Show loading state
            submitBtn.disabled = true;
            submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Processing...';
            
            const formData = new FormData(form);
            const videoSource = formData.get('videoSource');
            
            if (videoSource === 'upload') {
                const videoFile = formData.get('video');
                if (!videoFile) {
                    throw new Error('Please select a video file');
                }
                
                const response = await fetch('/process-video', {
                    method: 'POST',
                    body: formData
                });

                if (!response.ok) {
                    throw new Error('Network response was not ok');
                }

                const data = await response.json();
                
                if (data.status === 'success') {
                    // Update video player
                    processedVideoSource.src = data.processed_video;
                    processedVideo.load();
                    
                    // Show results section
                    noVideoPlaceholder.style.display = 'none';
                    resultSection.style.display = 'block';
                    
                    // Update detection results
                    updateDetectionResults(data.detections);
                    
                    // Show detection results section
                    detectionResults.style.display = 'block';
                } else {
                    throw new Error(data.message || 'Error processing video');
                }
            } else {
                // Handle drone feed
                const droneUrl = document.getElementById('droneUrl').value;
                if (!droneUrl) {
                    throw new Error('Please enter a drone feed URL');
                }
                
                // Start drone feed processing
                startDroneFeed(droneUrl);
            }
        } catch (error) {
            console.error('Error:', error);
            alert('Error processing video: ' + error.message);
        } finally {
            // Reset button state
            submitBtn.disabled = false;
            submitBtn.textContent = originalBtnText;
        }
    });

    function updateDetectionResults(detections) {
        resultsBody.innerHTML = '';
        
        detections.forEach(detection => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${formatTime(detection.timestamp)}</td>
                <td>${detection.disease}</td>
                <td>${(detection.confidence * 100).toFixed(2)}%</td>
                <td>(${detection.bbox.map(v => Math.round(v)).join(', ')})</td>
            `;
            resultsBody.appendChild(row);
        });
    }

    function formatTime(seconds) {
        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = Math.floor(seconds % 60);
        return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
    }

    // Handle export results
    exportResultsBtn.addEventListener('click', async function() {
        try {
            const response = await fetch('/export-results', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    results: Array.from(resultsBody.children).map(row => ({
                        time: row.cells[0].textContent,
                        disease: row.cells[1].textContent,
                        confidence: row.cells[2].textContent,
                        location: row.cells[3].textContent
                    }))
                })
            });

            if (!response.ok) {
                throw new Error('Network response was not ok');
            }

            // Create a download link for the CSV file
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'detection_results.csv';
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);
        } catch (error) {
            console.error('Error:', error);
            alert('Error exporting results: ' + error.message);
        }
    });

    // Handle drone feed
    function startDroneFeed(url) {
        // Hide placeholder and show video player
        noVideoPlaceholder.style.display = 'none';
        videoPlayer.style.display = 'block';
        videoCanvas.style.display = 'block';
        stopDetectionBtn.style.display = 'block';
        
        // Set up video source
        videoPlayer.src = url;
        videoPlayer.play().catch(error => {
            console.error('Error playing video:', error);
            alert('Error connecting to drone feed: ' + error.message);
        });
    }

    // Handle stop detection
    stopDetectionBtn.addEventListener('click', function() {
        if (videoPlayer.src) {
            videoPlayer.pause();
            videoPlayer.src = '';
            videoPlayer.style.display = 'none';
            videoCanvas.style.display = 'none';
            stopDetectionBtn.style.display = 'none';
            noVideoPlaceholder.style.display = 'block';
        }
    });
});
