/**
 * @NApiVersion 2.x
 * @NScriptType MapReduceScript
 * @Autor AF
 * @Company Naturalyst
 * @Name NAT | ACT CONTROL NUM GUIA | MR
 * @ScriptName: nat_ctl_num_gui_mr.js
 * idScript: customscript_nat_ctl_num_gui_mr.js
 * idDeploy: customdeploy_nat_ctl_num_gui_mr.js
 */
define(['N/record', 'N/search', 'N/log', 'N/runtime'], function(record, search, log, runtime) {

    function getInputData() {
        // Realizar una búsqueda de los registros customrecord_nat_numcontrol que no estén inactivos
        return search.create({
            type: 'customrecord_nat_numcontrol',
            filters: [
                ['isinactive', 'is', 'F']
            ],
            columns: ['internalid']
        });
    }

    function map(context) {
        // Parsear el valor del contexto para obtener el ID del registro
        var searchResult = JSON.parse(context.value);
        var recordId = searchResult.id;

        // Llamar a la función que actualiza el registro
        buscarcontrlguia(recordId);
    }

    function buscarcontrlguia(recordId) {
        // Obtener la fecha actual y el valor de iteración
        var dateNew = new Date();
        var iteracionNew = 1;
        log.audit('Datos a actualizar', dateNew + '-' + iteracionNew );
        try {
            // Cargar el registro
            var customRecord = record.load({ type: 'customrecord_nat_numcontrol', id: recordId });

            // Actualizar los campos necesarios
            customRecord.setValue({ fieldId: 'custrecord_nat_numcontrol_date', value: dateNew });
            customRecord.setValue({ fieldId: 'custrecord_nat_numcontrol_it', value: iteracionNew });

            // Guardar el registro
            customRecord.save();

            log.debug('Record Updated', 'Record ID: ' + recordId);
        } catch (e) {
            log.error('Error Updating Record', 'Record ID: ' + recordId + ' Error: ' + e.message);
        }
    }

    function reduce(context) {
        // No se necesita la fase de reducción para este caso específico
    }

    function summarize(summary) {
        // Resumir los resultados
        log.audit('Summary', 'Usage: ' + summary.usage);
        log.audit('Summary', 'Concurrency: ' + summary.concurrency);
        log.audit('Summary', 'Yields: ' + summary.yields);

    }

    return {
        getInputData: getInputData,
        map: map,
        reduce: reduce,
        summarize: summarize
    };
});
