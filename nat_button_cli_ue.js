/**
 * @NApiVersion 2.x
 * @NScriptType UserEventScript
 * @NModuleScope Public
 * @Autor AF
 * @Company Naturalyst
 * @Name NAT | BOTON CLIENTE 
 * @ScriptName: nat_button_cli_ue.js
 */
define(['N/record', 'N/ui/serverWidget', 'N/search','N/url'], function(record, serverWidget, search, url) {
    function beforeLoad(context) {
        if (context.type === context.UserEventType.VIEW) {
            var form = context.form;
            var esti = context.newRecord;
            var isprocessed = esti.getValue({ fieldId: 'custbody_nat_igualdad' }); 

            if (!isprocessed){

              
              //Carga de Script cliente.
                form.clientScriptFileId = search.create({
                    type   : 'clientscript',
                    filters: [ ['scriptid', 'is', 'customscript_nat_button_cli_cs'] ],
                    columns: ['scriptfile']
                }).run().getRange({ start: 0, end: 1 })[0].getValue({name: 'scriptfile'});

  
            // Agregar el botón "Disponibilizar Venta"
         form.addButton({
         id: 'custpage_disponibilizar_venta',
         label: 'Disponibilizar',
        functionName: 'redirectToSuitelet'  
         });
           }
        }
    }

   function beforeSubmit(context) {
        if (context.type !== context.UserEventType.CREATE && context.type !== context.UserEventType.EDIT) return;

        var estimacion = context.newRecord; // Obtener el registro en proceso de guardado
         var sub = estimacion.getValue('subsidiary');
       if (sub == 7) {
        // Obtener los valores de shipaddresslist y billaddresslist
        var shipAddressList = estimacion.getValue('shipaddresslist');
        var billAddressList = estimacion.getValue('billaddresslist');

        // Asignar a los campos personalizados custbody_condicion_1 y custbody_condicion_2
        estimacion.setValue({ fieldId: 'custbody_condicion_1',  value: shipAddressList });
        estimacion.setValue({ fieldId: 'custbody_condicion_2', value: billAddressList });
       }
    }

     return {
        beforeLoad: beforeLoad,
        beforeSubmit: beforeSubmit
    };
});
