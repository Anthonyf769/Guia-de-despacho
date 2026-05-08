/*- NombreArchivo: nat_guia_despacho_ue.js
- NombreScript   :  NAT | GUIA DESCAHO | ue
- IdScript       : customscript_nat_guia_despacho_ue
- Implementación : customdeploy_nat_guia_despacho_ue
- Descripción    : Script user event que muestra botones
- Autor          : AF
- FechaCreación  : 09-07-2024
*/

/**
 *@NApiVersion 2.0
 *@NScriptType UserEventScript
 *@NModuleScope Public
 *
 */

define( [ 'N/record', 'N/runtime', 'N/redirect', 'N/search', 'N/email', 'N/url' ],

    function( record, runtime, redirect,search, email, url ) {

        var language = runtime.getCurrentUser().getPreference( { name: 'LANGUAGE' } );
        lenguaje     = language.split( '_' )[ 0 ];

     
       function BotonApBeforeLoad(context) {
    try {
        if (context.type === context.UserEventType.VIEW) {
            var registro = context.newRecord;
            var estatus = registro.getValue({ fieldId: 'custrecord_nat_guia_carga_status' });
            var numguia = registro.getValue({ fieldId: 'custrecord_nat_guia_carga_num_guia' });
            log.debug('estatus', estatus);

            if (estatus === '1' && !numguia ) {
                context.form.addButton({
                    id: 'custpage_btn_aprobar',
                    label: (lenguaje === 'es') ? 'Aprobar' : 'Approve',
                    functionName: 'botonAprobar(' + registro.id + ')'
                });
                context.form.addButton({
                    id: 'custpage_btn_rechazar',
                    label: (lenguaje === 'es') ? 'Rechazar' : 'Reject',
                    functionName: 'botonRechazar(' + registro.id + ')'
                });
            } else if (estatus === '2' && numguia){
              context.form.removeButton( 'edit' );
              context.form.removeButton( 'print' );
              context.form.addButton({
                    id: 'custpage_btn_imprimir',
                    label: (lenguaje === 'es') ? 'Imprimir' : 'Print',
                    functionName: 'botonimpres(' + registro.id + ')'
                });
              context.form.addButton({
                    id: 'custpage_btn_imprimir2',
                    label: (lenguaje === 'es') ? 'Imprimir2' : 'Print',
                    functionName: 'botonimpres2(' + registro.id + ')'
                });
              context.form.addButton({
                    id: 'custpage_btn_liquidar',
                    label: (lenguaje === 'es') ? 'Liquidar' : 'Liquidate',
                    functionName: 'botonliq(' + registro.id + ')'
                });
            }
             else if (estatus === '3' && numguia){
              context.form.removeButton( 'edit' );
              context.form.removeButton( 'print' );}

            context.form.clientScriptModulePath = './nat_guia_despacho_fc.js';
        }

        if ((context.type === 'create' || context.type === 'copy') && runtime.executionContext === runtime.ContextType.USER_INTERFACE) {
            redirect.toSuitelet({
                scriptId: 'customscript_nat_guia_despacho_ss',
                deploymentId: 'customdeploy_nat_guia_despacho_ss'
            });
        }

     if (context.type === 'edit' && runtime.executionContext === runtime.ContextType.USER_INTERFACE) {
            var registro = context.newRecord;
            redirect.toSuitelet({ scriptId: 'customscript_nat_guia_despacho_ss', deploymentId: 'customdeploy_nat_guia_despacho_ss', parameters: { idGpo: registro.id} });
        }

    } catch (e) {
        log.error('BotonApBeforeLoad', 'Error BeforeLoad: ' + e);
    }
}

        function afterSubmit( context ) {

            try {

                if ( context.type == context.UserEventType.CREATE ){

                    var customerRecord = context.newRecord;
                   // var empleado      = runtime.getCurrentUser().id;

                    //enviaCorreos( empleado,  customerRecord.id );

                    }

            } catch (e) {
                log.error('Error en afterSubmit',e);
            }
        }

      /* function enviaCorreos( usuario,  registro ) {
            try {
                var results     = [];
                var rolDefinido = obtieneRolPermitido( );
                if( !rolDefinido ){
                    return;
                }
                var urlRegistro = 'https://6910621.app.netsuite.com' + url.resolveRecord({ recordType: 'customrecord_krv_prop_nc', recordId: registro, isEditMode: false });
                var mensaje = '';
                mensaje += '<html><body>';
                mensaje += '<div style="margin: 10px; text-aling:justify;">';
                mensaje +=  '<p>Estimado usuario, Se requiere de su aprobación para generar la nota de credito de la propuesta adjunta<br>';
                mensaje +=    '<a href="'+ urlRegistro +'">Ir al Registro de propuesta</a>';
                mensaje +=  '</p>';
                mensaje += '</div>';
                mensaje += '</body></html>';

                var employeeSearchObj = search.create( {  type: "employee",
                    filters: [
                        [ "role", "anyof", parseInt( rolDefinido )  ],
                        "AND",
                        [ "isinactive", "is", "F" ]
                    ],
                    columns: [
                        search.createColumn( { name: "internalid",  label: "Internal ID"  } )
                    ]
                } );

                var pages = employeeSearchObj.runPaged( { pageSize: 1000 } );
                pages.pageRanges.forEach( function ( page ) {
                    var actualPage = pages.fetch( { index: page.index } );
                    actualPage.data.forEach( function ( row ) {
                        results.push( row.getValue( 'internalid' ) );
                    } ) ;
                } );

                for( var i = 0; i < results.length; i+= 10 ) {
                    var recipients = results.slice( i, i + 10 );
                    email.send( {
                        author: usuario,
                        recipients: recipients,
                        subject: 'Aprobación para la generación de NOTA DE CRÉDITO',
                        body: mensaje,

                    } );
               }
            } catch ( ex ) {
                log.error( 'Error en enviaCorreos ', ex );
                return [];
            }
        }

        function obtieneRolPermitido( ){//aprobador
            try{

                var rolDefinido = 0;

                var busqueda = search.create({
                    type: "customrecord_krv_roles_nc",
                    filters:
                        [
                            ["custrecord_krv_action","anyof","2"]
                        ],
                    columns:
                        [

                            search.createColumn({name: "custrecord_krv_action", label: "Tipo de acción"}),
                            search.createColumn({name: "custrecord_krv_rol", label: "Rol"})
                        ]
                });
                busqueda.run().each(function(result){

                    rolDefinido = result.getValue( {name: "custrecord_krv_rol" } );

                });

                return rolDefinido;

            }catch(e){
                log.error( 'Error en obtieneRolPermitido ', e );
                return null;
            }
        }*/

        return {
            beforeLoad: BotonApBeforeLoad,
            afterSubmit: afterSubmit

        };
    });