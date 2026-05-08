/*- NombreArchivo: nat_guia_despacho_SS_AR.js
- NombreScript   : NAT |  GUIA DE DESPACHO | SS
- IdScript       : customscript_nat_guia_despacho_SS
- Implementación : customdeploy_nat_guia_despacho_SS
- Descripción    : Script que rechaza o aprueba una guia de despacho
- Autor          : AF
- FechaCreación  : 12-07-2024
*/

/**
 * @NApiVersion 2.x
 * @NScriptType Suitelet
 * @NModuleScope Public
 */

define( [ 'N/record', 'N/ui/serverWidget', 'N/runtime', 'N/search', 'N/redirect', 'N/format','N/task', 'N/email', 'N/url', 'N/ui/message', 'N/file', 'N/render' ],

    function ( record, uiserver, runtime, search, redirect, format, task, email, url, message, file, render ) {

        var language = runtime.getCurrentUser().getPreference( { name: 'LANGUAGE' } );
        var len      = language.split( '_' )[ 0 ];

    function onRequest( context ){

        if( context.request.method == 'GET' ){

            try{

            var idRecord    =  context.request.parameters.identificador;
            var tipo        =  context.request.parameters.tipo;

            log.debug( 'tipo', tipo );
            log.debug( 'idRecord', idRecord );
            
            if (tipo === 'rechazar') {
            
            var registro = obtenerInternalIds(idRecord);
            log.debug('obtenerInternalIds',registro);
            //ELiminar  ODV que se rechazan
           var totalIteraciones3 = registro.length;
           for (var l = 0; l < totalIteraciones3; l++) {
            var tranid = registro[l];
            try {
             // Cargar el registro 
             var guiaCargad = record.load({ type: 'customrecord_nat_guia_carga_d', id: tranid });
             var docValue = guiaCargad.getValue({ fieldId: 'custrecord_nat_guia_carga_d_doc' });
              // Actualiza el valor de custbody_nat_guia_carga_est_ped a 1 en la orden de venta especificada
              var salesOrder3 = record.load({ type: record.Type.SALES_ORDER, id: docValue });
              salesOrder3.setValue({ fieldId: 'custbody_nat_guia_carga_est_ped', value: 1 });
              var salesOrderId3 = salesOrder3.save();
              log.debug('Registro ODV actualizado a 1 por rechazo:', salesOrderId3);
              // Eliminar el registro
              record.delete({ type: 'customrecord_nat_guia_carga_d', id: tranid });
              log.debug('Registro eliminado con ID:', tranid);
           } catch (e) { log.error('Error al eliminar el registro con ID ' + tranid, e); }
       }
            var guiaCarga = record.load({ type: 'customrecord_nat_guia_carga', id: idRecord });
            guiaCarga.setValue({ fieldId: 'custrecord_nat_guia_carga_status', value: 4 });
            var rechazada = guiaCarga.save();
            log.debug('Registro rechazada con ID:',rechazada );
               redirect.toRecord({ type: 'customrecord_nat_guia_carga', id: idRecord });
            } else if (tipo === 'aprobar')  {
               var rec = record.load({ type: 'customrecord_nat_guia_carga', id: idRecord });
               var subsidiaria = rec.getValue({ fieldId: 'custrecord_nat_guia_carga_sub' });
               var numguia = obtenerValoresNumControl(subsidiaria);
               log.debug('numguia', numguia);
               rec.setValue({ fieldId: 'custrecord_nat_guia_carga_num_guia', value: numguia });
               rec.setValue({ fieldId: 'custrecord_nat_guia_carga_status', value: 2 });
               rec.save({ enableSourcing: true, ignoreMandatoryFields: true });
                redirect.toRecord({ type: 'customrecord_nat_guia_carga', id: idRecord });
              } else if (tipo === 'imprimir') {
                 var pdfObj =  buscaCabecera(idRecord);
                 log.debug('pdfObj', pdfObj);
              
                 const fileData = renderFile(pdfObj);
                 if (!fileData) {log.error('renderFile', 'No file data generated'); return;}
              
                 const fileObj = render.xmlToPdf({ xmlString: fileData });
                 fileObj.name = 'Guia_de_despacho_' + pdfObj.numguia + '.pdf';
                
                 log.debug('Antes de enviar el archivo'); // Registro para depurar antes de enviar el archivo
                context.response.writeFile({ file: fileObj, isInline: true });
             
                } else if (tipo === 'imprimir2') {
              
                 var pdfObj =  buscaCabecera(idRecord);
                 log.debug('pdfObj', pdfObj);
              
                 const fileData2 = renderFile2(pdfObj);
                 if (!fileData2) {log.error('renderFile2', 'No file data generated'); return;}
              
                 const fileObj2 = render.xmlToPdf({ xmlString: fileData2 });
                 fileObj2.name = 'Guia_de_despacho_' + pdfObj.numguia + '.pdf';
             
                 log.debug('Antes de enviar el archivo'); // Registro para depurar antes de enviar el archivo
                context.response.writeFile({ file: fileObj2, isInline: true });
      
                }
            } catch( e ){
                    log.error( 'Error en onRequest GET', e );
                    redirect.toRecord( { type: 'customrecord_nat_guia_carga', id: idRecord } );

                }
            }
        }

    function obtenerInternalIds(idregistro) {
            var searchObj = search.create({
                type: 'customrecord_nat_guia_carga_d',
                filters: [
                    ['custrecord_nat_guia_carga_d_join', 'is', idregistro]
                ],
                columns: [
                    'internalid'
                ]
            });
        
            var internalIds = [];
            var resultSet = searchObj.run();
            resultSet.each(function(result) {
                internalIds.push(result.getValue('internalid'));
                return true;
            });
        
            return internalIds;
        }

    function procesarFecha(fecha) {
        var partes = fecha.split('/');
        var año = partes[0];
        var mes = partes[1];
        var dia = partes[2];

        return dia + mes + año;
    }

    function obtenerValoresNumControl(subsidiaria) {
        var searchObj = search.create({
            type: 'customrecord_nat_numcontrol',
            filters: [
                ['custrecord_nat_numcontrol_sub', 'is', subsidiaria],
                'AND',
                ['isinactive', 'is', 'F']
            ],
            columns: [
                'custrecord_nat_numcontrol_date',
                'custrecord_nat_numcontrol_it','internalid'
            ]
        });

        var valorCombinado = '';
        var prox = null;
        var id = null;
        var resultSet = searchObj.run();
        resultSet.each(function(result) {
            var fecha = result.getValue('custrecord_nat_numcontrol_date');
            var itValue = parseInt(result.getValue('custrecord_nat_numcontrol_it'), 10);
            var idn = result.getValue('internalid');
            if (subsidiaria == 7){ var sub = 'NAT';} 
           
            var fechaProcesada = procesarFecha(fecha);
            valorCombinado = sub + '-' + fechaProcesada + '-' + itValue;
            var prox = itValue + 1;
            log.debug ('valores  ->> ', valorCombinado + '-' + prox + '-' + idn );

           var rec = record.load({ type: 'customrecord_nat_numcontrol', id: idn });
           rec.setValue({ fieldId: 'custrecord_nat_numcontrol_it', value: prox });
           rec.save({ enableSourcing: false, ignoreMandatoryFields: true });
           return false; 
      });

    return  valorCombinado;
    }

    function buscaCabecera(idRecord) {
        var registro = {};

        try {
            var recordCabecera = record.load({type: 'customrecord_nat_guia_carga', id: idRecord });

            registro.sub = recordCabecera.getValue('custrecord_nat_guia_carga_sub');
             // Llamar a la función para obtener los detalles de la subsidiaria
             var detallesSubsidiaria = obtenersub(registro.sub); 
            // Anexar los detalles de la subsidiaria al objeto registro
            registro.legalName = detallesSubsidiaria.legalName;
            registro.federalIdNumber = detallesSubsidiaria.federalIdNumber;
            registro.mainAddressText = detallesSubsidiaria.mainAddressText;
            registro.idtrasporte = recordCabecera.getValue('custrecord_nat_guia_carga_trasp');
            var trasporte = getTransportation(registro.idtrasporte);
            registro.trasporte = trasporte;
            var fechac = recordCabecera.getValue('created');
            var formtatfechac = formatFecha(fechac);
            registro.fechac = formtatfechac;
            registro.fechai = recordCabecera.getValue('custrecord_nat_guia_carga_fechai');
            registro.fechaf = recordCabecera.getValue('custrecord_nat_guia_carga_fechaf');
            registro.numguia = recordCabecera.getValue('custrecord_nat_guia_carga_num_guia');
            registro.idstatus = recordCabecera.getValue('custrecord_nat_guia_carga_status');
            registro.status = recordCabecera.getText('custrecord_nat_guia_carga_status');
            registro.idruta = recordCabecera.getValue('custrecord_nat_guia_carga_ruta');
            registro.ruta = recordCabecera.getText('custrecord_nat_guia_carga_ruta');
            registro.desvios = recordCabecera.getValue('custrecord_nat_guia_carga_desvios');
            registro.obssrva = recordCabecera.getValue('custrecord_nat_guia_carga_obser');
            registro.idchofer = recordCabecera.getValue('custrecord_nat_guia_carga_chofer');
            registro.chofer = recordCabecera.getText('custrecord_nat_guia_carga_chofer');
            registro.cedula = recordCabecera.getValue('custrecord_nat_guia_carga_ci');
            registro.idvehiculo = recordCabecera.getValue('custrecord_nat_guia_carga_veh');
            registro.vehiculo = recordCabecera.getText('custrecord_nat_guia_carga_veh');
            registro.placa = recordCabecera.getValue('custrecord_nat_guia_carga_placa');
            registro.pespsop = recordCabecera.getValue('custrecord_nat_guia_carga_peso_s');
            registro.totalamount = recordCabecera.getValue('custrecord_nat_guia_carga_total_amount');
            registro.totalpeso = recordCabecera.getValue('custrecord_nat_guia_carga_total_peso');
            registro.cancli = recordCabecera.getValue('custrecord_nat_guia_carga_can_cli');
            registro.costodestino = recordCabecera.getValue('custrecord_nat_guia_carga_costd');
            registro.costxdesv = recordCabecera.getValue('custrecord_nat_guia_cargacostxd');
            registro.costodespAdi = recordCabecera.getValue('custrecord_nat_guia_carga_costxda');
            registro.otrsogas = recordCabecera.getValue('custrecord_nat_guia_carga_gastosa');
            registro.valofle = recordCabecera.getValue('custrecord_nat_guia_carga_valor_flete');
            registro.valorfelp = recordCabecera.getValue('custrecord_nat_guia_carga_valor_fletep');

            registro.sublista = buscaDetalles(idRecord);

        } catch (e) { log.error({ title: 'Error loading record',  details: e }); }

        return registro;
    }

    function buscaDetalles(idRegistro) {
        var sublista = [];

        try {
            var searchResult = search.create({
                type: 'customrecord_nat_guia_carga_d',
                filters: [  ['custrecord_nat_guia_carga_d_join', 'is', idRegistro] ],
                columns: [
                    'internalid',
                    'custrecord_nat_guia_carga_d_amount',
                    'custrecord_nat_guia_carga_d_cajas',
                    'custrecord_nat_guia_carga_d_city',
                    'custrecord_nat_guia_carga_d_cli',
                    'custrecord_nat_guia_carga_d_date',
                    'custrecord_nat_guia_carga_d_doc',
                    'custrecord_nat_guia_carga_d_total_peso' ] });

            var resultSet = searchResult.run();
            var results = resultSet.getRange({ start: 0, end: 1000 });

            results.forEach(function(result) {
                var detalle = {};
                detalle.id = result.getValue('internalid');
                detalle.amoutodv = result.getValue('custrecord_nat_guia_carga_d_amount');
                detalle.cajas = result.getValue('custrecord_nat_guia_carga_d_cajas');
                detalle.idcity = result.getValue('custrecord_nat_guia_carga_d_city');
                detalle.city = result.getText('custrecord_nat_guia_carga_d_city');
                detalle.idcli = result.getValue('custrecord_nat_guia_carga_d_cli');
                detalle.cli = result.getText('custrecord_nat_guia_carga_d_cli');
                detalle.date = result.getValue('custrecord_nat_guia_carga_d_date');
                detalle.idodv = result.getValue('custrecord_nat_guia_carga_d_doc');
                detalle.odv = result.getText('custrecord_nat_guia_carga_d_doc');
                detalle.totalpesodv = result.getValue('custrecord_nat_guia_carga_d_total_peso');

                sublista.push(detalle);
            });

        } catch (e) { log.error({ title: 'Error in search', details: e }); }
      return sublista; 
    }

    function obtenersub(subsidiaria) {
    for (var i = 0; i < subsi.length; i++) {
        if (subsi[i].id == subsidiaria) {
            return {
                legalName: subsi[i].name,
                federalIdNumber: subsi[i].rif,
                mainAddressText: subsi[i].address
            };
        }
    }
    return {};
}

    function getTransportation(transporte) {
        var customRecordSearch = search.create({
        type: 'customrecord_nat_tab',
        filters: [['internalid', 'is', transporte]],
        columns: ['custrecord_nat_tab_pro']});

        var searchResult = customRecordSearch.run().getRange({start: 0,end: 1});
        if (searchResult.length > 0) {
            var custrecordNatTabPro = searchResult[0].getText('custrecord_nat_tab_pro');
            return custrecordNatTabPro;
        } else {return null;}
    }

    function formatFecha(fechaInput) {
    var dateObj;
    
    if (fechaInput) {
        dateObj = new Date(fechaInput);
        dateObj = new Date(dateObj.getTime() + dateObj.getTimezoneOffset() * 60000);  // Ajuste por la zona horaria
    } else {
        dateObj = new Date();
    }

    var formattedDate = ('0' + dateObj.getDate()).slice(-2) + '/' +
                        ('0' + (dateObj.getMonth() + 1)).slice(-2) + '/' +
                        dateObj.getFullYear();
    
    return formattedDate;
}

    const subsi = [
      { id: 7,
        name: 'Procesadora Naturalyst, S.A',
        rif: 'J306084754',
        address: 'CALLE EN PROYECTO QUE VA ALA AVENIDA VALMORE RODRIGUEZ LOCAL GALPON NRO 3435 SECTOR BARBULA VALENCIA NAGUANAGUA Carabobo 2005'
    } 
  ];

   const searchFile = function(fileName) {
      var internalId = '';
      var fileSearchObj = search.create({
            type: 'file',
            filters: [['name', 'is', fileName]],
            columns: ['internalid']
        });

       fileSearchObj.run().each(function (result) {
       internalId = result.getValue({ name: 'internalid' });
       return true; });
            
      return internalId;
        }

   function renderFile(pdfObj) {
    var templateName = 'guia_de_carga_pdf.xml';
    var fileId = searchFile(templateName);

    if (!fileId) {
        log.debug('No se encontró el archivo de plantilla para la creación del archivo.');
        return; // Salir de la función si no se encuentra el archivo
    }

    var fileRecord = file.load({ id: fileId });
    var fileContent = fileRecord.getContents();
    var fileData = JSON.stringify(pdfObj);
    var renderer = render.create();

    renderer.templateContent = fileContent;
    renderer.addCustomDataSource({
        format: render.DataSource.JSON,
        alias: 'general',
        data: fileData
    });

    fileContent = renderer.renderAsString();
     
    return fileContent;
}

  function renderFile2(pdfObj) {
    var templateName = 'guia_de_carga2_pdf.xml';
    var fileId = searchFile(templateName);

    if (!fileId) {
        log.debug('No se encontró el archivo de plantilla para la creación del archivo.');
        return; // Salir de la función si no se encuentra el archivo
    }

    var fileRecord = file.load({ id: fileId });
    var fileContent = fileRecord.getContents();
    var fileData = JSON.stringify(pdfObj);
    var renderer = render.create();

    renderer.templateContent = fileContent;
    renderer.addCustomDataSource({
        format: render.DataSource.JSON,
        alias: 'general',
        data: fileData
    });

    fileContent = renderer.renderAsString();
     
    return fileContent;
}
 


    return{
            onRequest: onRequest
    }
});