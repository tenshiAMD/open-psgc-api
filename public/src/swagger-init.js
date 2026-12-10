window.addEventListener('DOMContentLoaded', () => {
  window.ui = SwaggerUIBundle({
    url: './docs.json',
    dom_id: '#swagger-ui',
    deepLinking: true,
    displayRequestDuration: true,
    filter: true,
    supportedSubmitMethods: ['get'], // Restricts "Try it out" to read-only GET requests
    validatorUrl: null,
    presets: [
      SwaggerUIBundle.presets.apis,
      SwaggerUIStandalonePreset
    ],
    layout: 'BaseLayout'
  });
});
