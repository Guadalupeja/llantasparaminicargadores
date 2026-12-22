{{-- RGX_MINICARGADORES_HUBSPOT_LEAD_V1: solo confirmaciones de HubSpot, sin datos personales. --}}
<script>
(function (w) {
  'use strict';
  if (w.RgxMinicargadoresHubspotLead) return;

  var allowedFormId = 'f8177bc5-6a7b-4364-92a4-1731bef2ecdd';
  var sequence = 0;

  w.RgxMinicargadoresHubspotLead = {
    createCallback: function (formId) {
      var reported = false;
      return function () {
        if (reported || String(formId).toLowerCase() !== allowedFormId) return;
        // Una confirmación por instancia renderizada. No inspeccionar $form ni submissionValues.
        reported = true;
        try {
          w.dataLayer = w.dataLayer || [];
          w.dataLayer.push({
            event: 'rgx_minicargadores_lead_success',
            form_id: allowedFormId,
            portal_id: '7547674',
            lead_source: 'hubspot_form',
            event_id: 'rgx-mini-hs-' + Date.now().toString(36) + '-' + (++sequence) + '-' + Math.random().toString(36).slice(2, 10)
          });
        } catch (error) {
          // La medición no debe interrumpir la confirmación ni la redirección del formulario.
          reported = false;
        }
      };
    }
  };
})(window);
</script>
