/**
 * @NApiVersion 2.x
 * @NScriptType ClientScript
 * @NModuleScope Public
 * @Autor AF
 * @Company Naturalyst
 * @Name NAT | BOTON CLIENTE 
 * @ScriptName: nat_button_cli_cs.js
 */
define(['N/currentRecord', 'N/ui/message', 'N/url'], function (currentRecord, message, url) {

    function pageInit(context) {
        var form = context.currentRecord;

        // Crear el botón "Disponibilizar Venta"
        /* form.addButton({
            id: 'custpage_disponibilizar_venta',
            label: 'Disponibilizar Venta',
            functionName: 'redirectToSuitelet'
        });*/
    }

    function redirectToSuitelet() {
        var rec = currentRecord.get();
       log.debug('rec',rec);
      
        // Construir la URL del Suitelet pasando los campos como parámetros
        var suiteletUrl = url.resolveScript({
            scriptId: 'customscriptnat_dispo_odv_fs',  // El ID de tu Suitelet
            deploymentId: 'customdeploynat_dispo_odv_fs', // El ID del deployment de tu Suitelet
            params: {datosEstimacion: rec.id }
        });

        // Redirigir a la nueva ventana del Suitelet con los datos
        window.open(suiteletUrl, '_blank');
    }

    return {
        pageInit: pageInit,
        redirectToSuitelet: redirectToSuitelet
    };
});
