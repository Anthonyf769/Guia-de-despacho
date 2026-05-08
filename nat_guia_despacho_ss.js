/**
 * @NApiVersion 2.0
 * @NScriptType Suitelet
 * @NModuleScope Public
 * @Autor AF
 * @Company Naturalyst
 * @Name NAT | GUIA DESPACHO | SS
 * @ScriptName:  nat_guia_despacho_ss.js
 * idScript: customscript_nat_guia_despacho_ss.js
 * idDeploy: customdeploy_nat_guia_despacho_ss.js
 */
 define( [ 'N/record', 'N/ui/serverWidget', 'N/runtime', 'N/search', 'N/redirect', 'N/email', 'N/url', 'N/format' ],

    function ( record, uiserver, runtime, search, redirect, email, url, format ) {

       var language = runtime.getCurrentUser().getPreference({ name: 'LANGUAGE' });
       var len = language.split('_')[0];

    function onRequest(context) {
        if (context.request.method === 'GET') {
            try {
                var form = showRequestForm(context);
                llenaSublista( context, form );
                context.response.writePage(form);
            } catch (e) {
                log.error('Error en onRequest GET', e);
            }
        } else if (context.request.method === 'POST') {
            try {
                iniciaProceso(context);
            } catch (e) {
                log.error('Error en onRequest POST', e);
            }
        }
    }

    function showRequestForm(context) {
        var subsidiaria = context.request.parameters.subsidiaria;
        var vendor = context.request.parameters.vendor;
        var fechai = context.request.parameters.fechai;
        var fechaf = context.request.parameters.fechaf;
        var ruta = context.request.parameters.ruta;
        var desvios = context.request.parameters.desvios;
        var observacion = context.request.parameters.observacion;
        var chofer = context.request.parameters.chofer;
        var cedula = context.request.parameters.cedula;
        var vehiculo = context.request.parameters.vehiculo;
        var placa = context.request.parameters.placa;
        var pesoc = context.request.parameters.pesoc;
        var totalamount =  context.request.parameters.totalamount; 
        var totalpeso =  context.request.parameters.totalpeso;
        var cancli =  context.request.parameters.cancli;
        var costod =  context.request.parameters.costod;
        var costoxd =  context.request.parameters.costoxd;
        var costodA =  context.request.parameters.costodA;
        var gastosO =  context.request.parameters.gastosO;
        var valorflete =  context.request.parameters.valorflete;
        var valorfletep =  context.request.parameters.valorfletep;
        var error =  context.request.parameters.error; 
        var gpoPaymentID    = context.request.parameters.idGpo;

      if (gpoPaymentID) {
            const gpo   = record.load({ type: 'customrecord_nat_guia_carga', id: gpoPaymentID });
            var dataGpo = getDataGroup(gpo);
            var numguia = dataGpo.numguia; 
            var status = dataGpo.status 
        var guiaCargaDetails = getGuiaCargaDetails(gpoPaymentID);
          }
      log.debug('gpoPaymentID', gpoPaymentID);

      log.debug('subsidiaria',subsidiaria);
      log.debug('vendor',vendor);
      log.debug('fechai',fechai);
      log.debug('fechaf',fechaf);

      var formattedDatei =formatFecha(fechai);
      var formattedDatef =formatFecha(fechaf);

        // Crear formulario
        var form = uiserver.createForm({   title: 'Guía de Despacho'  });

        var divF = form.addFieldGroup({ id: 'filtros', label: 'Información Principal' });
        var divR = form.addFieldGroup({ id: 'ruta', label: 'Ruta' });
        var divD = form.addFieldGroup({ id: 'datos', label: 'Datos Vehiculo/Chofer' });
        var divC = form.addFieldGroup({ id: 'costos', label: 'Costos' });
        var flderror        = form.addField( { id: 'custpage_error',       type: uiserver.FieldType.TEXT,    label:  'Error',   container:'filtros' } );

        // Agregar campos al formulario
      var fldSubsidiaria = form.addField({
            id: 'custpage_subsidiaria',
            type: uiserver.FieldType.SELECT,
            label: 'Empresa',
            source: 'subsidiary',
            container: 'filtros'
        });
      if (ruta ==  null && vendor == null){
      var fldvendor = form.addField({
            id: 'custpage_transporte',
            type: uiserver.FieldType.SELECT,
            label: 'Transporte Encargado',
            container: 'filtros',
            source: 'customrecord_nat_tab'
        });
       var fldroute = form.addField({
            id: 'custpage_ruta',
            type: uiserver.FieldType.SELECT,
            label: 'Ruta',
            container: 'ruta',
            source: 'customlist_lis_destino'
        });} else {
        var fldvendor = form.addField({
            id: 'custpage_transporte',
            type: uiserver.FieldType.SELECT,
            label: 'Transporte Encargado',
            container: 'filtros'
        });
       var fldroute = form.addField({
            id: 'custpage_ruta',
            type: uiserver.FieldType.SELECT,
            label: 'Ruta',
            container: 'ruta'
        });}
      if(subsidiaria){
         var pro   =  getTransportesEncargados(subsidiaria);
                fldvendor.addSelectOption( { value : '',  text : '' } );
                for( var i = 0; pro && i < pro.length; i++ ){
                    //var combinedText = pro[i].id + ' ' + pro[i].name;
                    fldvendor.addSelectOption( { value : pro[ i ].id, text : pro[i].name } ); 
                }}
      var flddate = form.addField({
            id: 'custpage_fecha_despacho',
            type: uiserver.FieldType.DATE,
            label: 'Fecha Inicial',
            container: 'filtros'
        });
      var flddatef = form.addField({
            id: 'custpage_fecha_despachof',
            type: uiserver.FieldType.DATE,
            label: 'Fecha final',
            container: 'filtros'
        });
      var fldnumdoc = form.addField({
            id: 'custpage_num_guia',
            type: uiserver.FieldType.TEXT,
            label: 'Nº Guía',
            container: 'filtros'
        }).updateDisplayType({
            displayType: uiserver.FieldDisplayType.INLINE
        });
      var fldidguia = form.addField({
            id: 'custpage_id_guia',
            type: uiserver.FieldType.TEXT,
            label: 'ID Guía',
            container: 'filtros'
        }).updateDisplayType({
            displayType: uiserver.FieldDisplayType.HIDDEN
        });
      if(vendor){
         var tabdet = tabuladorDetalle(vendor);
         log.debug('tabdet',tabdet);
          fldroute.addSelectOption( { value : '',  text : '' } );
            for( var i = 0; tabdet && i < tabdet.length; i++ ){
               // var combinedText = tabdet[i].iddest + ' ' + tabdet[i].dest;
              fldroute.addSelectOption( { value : tabdet[ i ].iddest, text : tabdet[i].dest } ); 
            }}
      var flddesvio = form.addField({
            id: 'custpage_desvios',
            type: uiserver.FieldType.INTEGER,
            label: 'Desvios',
            container: 'ruta'
        });
       // Campos de observaciones y conductor
      var fldobsrv = form.addField({
            id: 'custpage_observaciones',
            type: uiserver.FieldType.TEXTAREA,
            label: 'Observaciones',
            container: 'ruta'
        });
      var fldConductor = form.addField({
            id: 'custpage_conductor',
            type: uiserver.FieldType.SELECT,
            label: 'Conductor',
            container: 'datos'
        });
      var chofer = buscarchofer();
          fldConductor.addSelectOption( { value : '',  text : '' } );
                for( var i = 0; chofer && i < chofer.length; i++ ){
                    fldConductor.addSelectOption( { value : chofer[ i ].id, text : chofer[i].name } ); 
                }
      
      var fldci = form.addField({
            id: 'custpage_cedula',
            type: uiserver.FieldType.TEXT,
            label: 'Cédula de Identidad',
            container: 'datos'
        });
      var flpCamion = form.addField({
            id: 'custpage_camion',
            type: uiserver.FieldType.SELECT,
            label: 'Vehiculo',
            container: 'datos'
        });  
      var camion = buscarRegistros();
          flpCamion.addSelectOption( { value : '',  text : '' } );
                for( var i = 0; camion && i < camion.length; i++ ){
                   // var combinedText = camion[i].id + ' ' + camion[i].name;
                    flpCamion.addSelectOption( { value : camion[ i ].id, text : camion[i].name } ); 
                }

      var flpPesCa = form.addField({
            id: 'custpage_peso_ca',
            type: uiserver.FieldType.FLOAT,
            label: 'Peso Vehiculo',
            container: 'datos'
        });    
      var fldplaca = form.addField({
            id: 'custpage_placa',
            type: uiserver.FieldType.TEXT,
            label: 'Placa',
            container: 'datos'
        });
    
        // Agregar sublista
        var sublist = form.addSublist({
            id: 'custpage_sublist_tran',
            type: uiserver.SublistType.LIST,
            label: 'Detalles de Despacho'
        });
        sublist.addMarkAllButtons();
        var fldCheck   = sublist.addField( { id: 'custpage_marked',      type: uiserver.FieldType.CHECKBOX,label: 'Select' } );
       var flpsbu1 = sublist.addField({
            id: 'custpage_num_id_document',
            type: uiserver.FieldType.INTEGER,
            label: 'Nº Document'
        });
      sublist.addField({
            id: 'custpage_id_tran',
            type: uiserver.FieldType.INTEGER,
            label: 'Trand. Id'
        });

      var flpesta = sublist.addField({
            id: 'custpage_id_estatus',
            type: uiserver.FieldType.INTEGER,
            label: 'Id. Estatus'
        });
        sublist.addField({
            id: 'custpage_estatus',
            type: uiserver.FieldType.TEXT,
            label: 'Estatus'
        });
        sublist.addField({
            id: 'custpage_num_document',
            type: uiserver.FieldType.TEXT,
            label: 'Nº Document'
        });
        sublist.addField({
            id: 'custpage_fecha_pedido',
            type: uiserver.FieldType.DATE,
            label: 'Fecha de Pedido'
        });
        var flpsbu2 = sublist.addField({
            id: 'custpage_id_ciudad',
            type: uiserver.FieldType.INTEGER,
            label: 'Ciudad'
        });
        sublist.addField({
            id: 'custpage_ciudad',
            type: uiserver.FieldType.TEXT,
            label: 'Ciudad'
        });
        var flpsbu3 =  sublist.addField({
            id: 'custpage_id_cliente',
            type: uiserver.FieldType.INTEGER,
            label: 'ID Cliente'
        });
        sublist.addField({
            id: 'custpage_cliente',
            type: uiserver.FieldType.TEXT,
            label: 'Cliente'
        });
        sublist.addField({
            id: 'custpage_unidad',
            type: uiserver.FieldType.TEXT,
            label: 'Cajas'
        });
        sublist.addField({
            id: 'custpage_total',
            type: uiserver.FieldType.CURRENCY,
            label: 'Total $'
        });
        sublist.addField({
            id: 'custpage_pesobruto',
            type: uiserver.FieldType.FLOAT,
            label: 'Total Peso'
        });
       var flpsbu5 = sublist.addField({
            id: 'custpage_fac',
            type: uiserver.FieldType.SELECT,
            label: 'Factura'
        });
      flpsbu5.addSelectOption( { value : '',  text : '' }); 
       if (numguia){
      for (var j = 0; j < guiaCargaDetails.length; j++) {
       var factura = getSalesInvoices(guiaCargaDetails[j].iddoc);
        if (factura){
         for( var i = 0; factura && i < factura.length; i++ ){
          flpsbu5.addSelectOption( { value : factura[ i ].id, text : factura[i].tranid } ); 
          } }else { flpsbu5.addSelectOption( { value : '',  text : '' } );}
        }}
          
       var flpfechade = sublist.addField({
            id: 'custpage_fechadesp',
            type: uiserver.FieldType.DATE,
            label: 'Fecha de Despacho'
        });
       var flpfechaliq = sublist.addField({ 
            id: 'custpage_fechaliq',
            type: uiserver.FieldType.DATE,
            label: 'Fecha de Liquidacion'
        }); 

        // Agregar campos de costos
      var fldtotalfac =  form.addField({
            id: 'custpage_total_fac',
            type: uiserver.FieldType.CURRENCY,
            label: 'Total Amount',
            container: 'costos'
        })
      var fldtotalpeso =  form.addField({
            id: 'custpage_total_peso',
            type: uiserver.FieldType.CURRENCY,
            label: 'Total Peso',
            container: 'costos'
        })
      var fldcancli =  form.addField({
            id: 'custpage_can_cliente',
            type: uiserver.FieldType.INTEGER,
            label: 'Can. Clientes',
            container: 'costos'
        })  
      var fldcostxdes =  form.addField({
            id: 'custpage_costo_destino',
            type: uiserver.FieldType.FLOAT,
            label: 'Costo Por Destino',
            container: 'costos'
        })
      var fldcostxdesv =  form.addField({
            id: 'custpage_costo_desvio',
            type: uiserver.FieldType.FLOAT,
            label: 'Costo Por Desvio',
            container: 'costos'
        })
      var fldcostxdesA = form.addField({
            id: 'custpage_costo_adicional',
            type: uiserver.FieldType.FLOAT,
            label: 'Costo por Despacho Adicional',
            container: 'costos'
        })
      var fldcostotrg =form.addField({
            id: 'custpage_otros_gastos',
            type: uiserver.FieldType.FLOAT,
            label: 'Otros Gastos Asociados',
            container: 'costos'
        })
       // Agregar campo de valor de flete
       var fldvalortotal = form.addField({
            id: 'custpage_valor_flete',
            type: uiserver.FieldType.FLOAT,
            label: 'VALOR DE FLETE',
            container: 'costos'
        })
       var fldvalortotalp = form.addField({
            id: 'custpage_valor_flete_proc',
            type: uiserver.FieldType.PERCENT,
            label: '% VALOR DE FLETE',
            container: 'costos'
        })

      fldSubsidiaria.setHelpText( { help : ( len == 'es' ) ? "Valor de la subsidiaria para filtrar los pagos" : 'Subsidiary value to filter payments' } );
      fldvalortotal.updateDisplayType( { displayType: uiserver.FieldDisplayType.DISABLED } );
      //fldcostotrg.updateDisplayType( { displayType: uiserver.FieldDisplayType.DISABLED } );
      fldcostxdesA.updateDisplayType( { displayType: uiserver.FieldDisplayType.DISABLED } );
      fldcostxdesv.updateDisplayType( { displayType: uiserver.FieldDisplayType.DISABLED } );
      fldcostxdes.updateDisplayType( { displayType: uiserver.FieldDisplayType.DISABLED } );
      fldplaca.updateDisplayType( { displayType: uiserver.FieldDisplayType.DISABLED } );
      flpPesCa.updateDisplayType( { displayType: uiserver.FieldDisplayType.DISABLED } );
      fldci.updateDisplayType( { displayType: uiserver.FieldDisplayType.DISABLED } );
      fldtotalfac.updateDisplayType( { displayType: uiserver.FieldDisplayType.DISABLED } );
      fldtotalpeso.updateDisplayType( { displayType: uiserver.FieldDisplayType.DISABLED } );
      fldcancli.updateDisplayType( { displayType: uiserver.FieldDisplayType.DISABLED } );
      fldvalortotalp.updateDisplayType( { displayType: uiserver.FieldDisplayType.DISABLED } );
      flderror.updateDisplayType( { displayType: uiserver.FieldDisplayType.HIDDEN } );
      flpsbu1.updateDisplayType( { displayType: uiserver.FieldDisplayType.HIDDEN } );
      flpsbu2.updateDisplayType( { displayType: uiserver.FieldDisplayType.HIDDEN } );
      flpsbu3.updateDisplayType( { displayType: uiserver.FieldDisplayType.HIDDEN } );
      flpesta.updateDisplayType( { displayType: uiserver.FieldDisplayType.HIDDEN } );

      if ( status == 1 || status == 3 || status == null) {
        flpfechade.updateDisplayType( { displayType: uiserver.FieldDisplayType.HIDDEN } ); 
        flpfechaliq.updateDisplayType( { displayType: uiserver.FieldDisplayType.HIDDEN } );
        flpsbu5.updateDisplayType( { displayType: uiserver.FieldDisplayType.HIDDEN } );
      }

      if (numguia){
        fldcostotrg.updateDisplayType( { displayType: uiserver.FieldDisplayType.DISABLED } );
        fldobsrv.updateDisplayType( { displayType: uiserver.FieldDisplayType.DISABLED } );
        fldConductor.updateDisplayType( { displayType: uiserver.FieldDisplayType.DISABLED } );
        flpCamion.updateDisplayType( { displayType: uiserver.FieldDisplayType.DISABLED } );
        flddesvio.updateDisplayType( { displayType: uiserver.FieldDisplayType.DISABLED } );
        flpfechade.updateDisplayType( { displayType: uiserver.FieldDisplayType.ENTRY } ); 
        flpfechaliq.updateDisplayType( { displayType: uiserver.FieldDisplayType.ENTRY } );
        flpsbu5.updateDisplayType( { displayType: uiserver.FieldDisplayType.ENTRY } );
      }

     if (dataGpo) {
       fldSubsidiaria.updateDisplayType( { displayType: uiserver.FieldDisplayType.DISABLED } );
       fldroute.updateDisplayType( { displayType: uiserver.FieldDisplayType.DISABLED } );
       fldvendor.updateDisplayType( { displayType: uiserver.FieldDisplayType.DISABLED } );
       flddate.updateDisplayType( { displayType: uiserver.FieldDisplayType.DISABLED } );
       flddatef.updateDisplayType( { displayType: uiserver.FieldDisplayType.DISABLED } );
    form.getField({ id: 'custpage_subsidiaria' }).defaultValue = dataGpo.subsidiaria;
    form.getField({ id: 'custpage_transporte' }).defaultValue = dataGpo.vendor;
    form.getField({ id: 'custpage_fecha_despacho' }).defaultValue = dataGpo.fechai;
    form.getField({ id: 'custpage_fecha_despachof' }).defaultValue = dataGpo.fechaf;
    form.getField({ id: 'custpage_num_guia' }).defaultValue = dataGpo.numguia;
    form.getField({ id: 'custpage_id_guia' }).defaultValue = dataGpo.idGpo;
    form.getField({ id: 'custpage_ruta' }).defaultValue = dataGpo.ruta;
    form.getField({ id: 'custpage_desvios' }).defaultValue = dataGpo.desvios;
    form.getField({ id: 'custpage_observaciones' }).defaultValue = dataGpo.observacion;
    form.getField({ id: 'custpage_conductor' }).defaultValue = dataGpo.chofer;
    form.getField({ id: 'custpage_cedula' }).defaultValue = dataGpo.cedula;
    form.getField({ id: 'custpage_camion' }).defaultValue = dataGpo.vehiculo;
    form.getField({ id: 'custpage_placa' }).defaultValue = dataGpo.placa;
    form.getField({ id: 'custpage_peso_ca' }).defaultValue = dataGpo.pesoc;
    form.getField({ id: 'custpage_total_fac' }).defaultValue = dataGpo.totalamount;
    form.getField({ id: 'custpage_total_peso' }).defaultValue = dataGpo.totalpeso;
    form.getField({ id: 'custpage_can_cliente' }).defaultValue = dataGpo.cancli;
    form.getField({ id: 'custpage_costo_destino' }).defaultValue = dataGpo.costod;
    form.getField({ id: 'custpage_costo_desvio' }).defaultValue = dataGpo.costoxd;
    form.getField({ id: 'custpage_costo_adicional' }).defaultValue = dataGpo.costodA;
    form.getField({ id: 'custpage_otros_gastos' }).defaultValue = dataGpo.gastosO;
    form.getField({ id: 'custpage_valor_flete' }).defaultValue = dataGpo.valorflete;
    form.getField({ id: 'custpage_valor_flete_proc' }).defaultValue = dataGpo.valorfletep;
} else {
    form.getField({ id: 'custpage_subsidiaria' }).defaultValue = subsidiaria;
    form.getField({ id: 'custpage_transporte' }).defaultValue = vendor;
    form.getField({ id: 'custpage_fecha_despacho' }).defaultValue = formattedDatei;
    form.getField({ id: 'custpage_fecha_despachof' }).defaultValue = formattedDatef;
    form.getField({ id: 'custpage_valor_flete' }).defaultValue = 0.00;
    form.getField({ id: 'custpage_otros_gastos' }).defaultValue = 0.00;
    form.getField({ id: 'custpage_costo_adicional' }).defaultValue = 0.00;
    form.getField({ id: 'custpage_costo_desvio' }).defaultValue = 0.00;
    form.getField({ id: 'custpage_costo_destino' }).defaultValue = 0.00;
    form.getField({ id: 'custpage_total_fac' }).defaultValue = 0.00;
    form.getField({ id: 'custpage_total_peso' }).defaultValue = 0.00;
    form.getField({ id: 'custpage_can_cliente' }).defaultValue = 0.00;
    form.getField({ id: 'custpage_valor_flete_proc' }).defaultValue = 0.00;
}

      flderror.defaultValue        = error;
 
    // Botones del formulario
    form.addSubmitButton({ label: 'Guardar'});
    form.clientScriptModulePath = './nat_guia_despacho_fc.js';
    context.response.writePage(form);
    return form;
    }

  function getTransportesEncargados(subsidiaria) {
        var vendorSearch = search.create({
            type: 'customrecord_nat_tab',
            filters: [
                ['custrecord_nat_tab_sub', 'is', subsidiaria]
            ],
            columns: ['internalid','custrecord_nat_tab_pro']
        });

        var transportes = [];
        vendorSearch.run().each(function (result) {
            transportes.push({
                id: result.getValue('internalid'),
                name: result.getText('custrecord_nat_tab_pro')
            });
            return true; // Continuar con el siguiente resultado
        });

        return transportes;
    }

  function buscarRegistros() {
        var searchObj = search.create({
            type: 'customrecord_krv_truck', // Tipo de registro a buscar
            columns: ['internalid', 'name', 'custrecord_krv_plates'] // Columnas a recuperar
        });
    
        var resultSet = searchObj.run(); // Ejecutar la búsqueda
        var results = []; // Array para almacenar los resultados
    
        // Iterar sobre los resultados
        resultSet.each(function(result) {
            var id = result.getValue({
                name: 'internalid' // Obtener el valor del campo internalid
            });
    
            var name = result.getValue({
                name: 'name' // Obtener el valor del campo name
            });
    
            var plates = result.getValue({
                name: 'custrecord_krv_plates' // Obtener el valor del campo custrecord_krv_plates
            });
    
            // Agregar el resultado al array
            results.push({
                id: id,
                name: name,
                plates: plates
            });
    
            // Continuar procesando más resultados si los hay
            return true;
        });
    
        // Devolver los resultados encontrados
        return results;
    }

  function buscarchofer() {
    var searchObj = search.create({
        type: 'customrecord_krv_transportista', // Tipo de registro a buscar
        columns: ['internalid', 'name', 'custrecord_krv_cino'] // Columnas a recuperar
    });

    var resultSet = searchObj.run(); // Ejecutar la búsqueda
    var results = []; // Array para almacenar los resultados

    // Iterar sobre los resultados
    resultSet.each(function(result) {
        var id = result.getValue({
            name: 'internalid' // Obtener el valor del campo internalid
        });

        var name = result.getValue({
            name: 'name' // Obtener el valor del campo name
        });

        var cino = result.getValue({
            name: 'custrecord_krv_cino' // Obtener el valor del campo custrecord_krv_cino
        });

        // Agregar el resultado al array
        results.push({
            id: id,
            name: name,
            cino: cino
        });

        // Continuar procesando más resultados si los hay
        return true;
    });

    // Devolver los resultados encontrados
    return results;
}

  function llenaSublista( context, form ){
     try{
       var subsidiaria =  context.request.parameters.subsidiaria;
       var vendor = context.request.parameters.vendor;
       var fechai = context.request.parameters.fechai;
       var fechaf = context.request.parameters.fechaf;
       var gpoPaymentID    = context.request.parameters.idGpo;
       if (gpoPaymentID) {
         const gpo   = record.load({ type: 'customrecord_nat_guia_carga', id: gpoPaymentID });
         var dataGpo = getDataGroup(gpo);
         var numguia = dataGpo.numguia;
         var guiaCargaDetails = getGuiaCargaDetails(gpoPaymentID);
         log.debug('guiaCargaDetails', guiaCargaDetails);
         var subsidiaria =  dataGpo.subsidiaria;
         var fechai = dataGpo.fechai;
         var fechaf = dataGpo.fechaf;
        }
       
         if( !subsidiaria  || !fechai || !fechaf){
             return;
                }
      if (numguia) {
    var paymentList = form.getSublist({ id: 'custpage_sublist_tran' });
    var count = 0;
    if (guiaCargaDetails && guiaCargaDetails.length > 0) {
        for (var j = 0; j < guiaCargaDetails.length; j++) {
            try {
                // Set the sublist values
                paymentList.setSublistValue({ id: 'custpage_marked', line: count, value: 'T' });
                paymentList.setSublistValue({ id: 'custpage_id_tran', line: count, value: guiaCargaDetails[j].internalid });
                paymentList.setSublistValue({ id: 'custpage_num_id_document', line: count, value: guiaCargaDetails[j].iddoc });
                paymentList.setSublistValue({ id: 'custpage_id_estatus', line: count, value: dataGpo.status });
                paymentList.setSublistValue({ id: 'custpage_estatus', line: count, value: dataGpo.statustex });
                paymentList.setSublistValue({ id: 'custpage_num_document', line: count, value: guiaCargaDetails[j].doc });
                paymentList.setSublistValue({ id: 'custpage_fecha_pedido', line: count, value: guiaCargaDetails[j].date });
                paymentList.setSublistValue({ id: 'custpage_id_ciudad', line: count, value: guiaCargaDetails[j].idcity });
                paymentList.setSublistValue({ id: 'custpage_ciudad', line: count, value: guiaCargaDetails[j].city });
                paymentList.setSublistValue({ id: 'custpage_id_cliente', line: count, value: guiaCargaDetails[j].idclient });
                paymentList.setSublistValue({ id: 'custpage_cliente', line: count, value: guiaCargaDetails[j].client });
                paymentList.setSublistValue({ id: 'custpage_unidad', line: count, value: guiaCargaDetails[j].boxes });
                paymentList.setSublistValue({ id: 'custpage_total', line: count, value: parseFloat(guiaCargaDetails[j].amount) });
                paymentList.setSublistValue({ id: 'custpage_pesobruto', line: count, value: guiaCargaDetails[j].totalWeight });
                count++;
            } catch (e) {
                log.error({ title: 'Error setting sublist value', details: e });
            }
        }
    } else {
        log.error({ title: 'Error', details: 'guiaCargaDetails is undefined or empty' });
    }
} else {

      var formattedDatei =formatFecha(fechai);
      var formattedDatef =formatFecha(fechaf);
                             
      var busqueda = buscarFacturas(subsidiaria, formattedDatei, formattedDatef);
      log.audit('busqueda', busqueda);
      if( !buscarFacturas ){return;} else {
        var busqueda1 = [];
        // Recorrer el array busqueda
        for (var i = 0; i < busqueda.length; i++) {
         var estatus = busqueda[i].idestausguia;
         var odv = busqueda[i].id;
         if (estatus == 1) { busqueda1.push(busqueda[i]);
         } else if (estatus == 2 && guiaCargaDetails) { 
              var found = false;
              for (var j = 0; j < guiaCargaDetails.length; j++) {
                if (odv == guiaCargaDetails[j].iddoc) {
                  found = true;
                  break;
               }
             }
           if (found) { busqueda1.push(busqueda[i]); }
          }
       }
      }
       
      var paymentList  = form.getSublist( { id: 'custpage_sublist_tran' } );

      var count = 0;

    for (var i = 0; i < busqueda1.length; i++) {
    var fac = busqueda1[i].id;
    if (guiaCargaDetails){
    for (var j = 0; j < guiaCargaDetails.length; j++) {
        if (fac == guiaCargaDetails[j].iddoc) {
            paymentList.setSublistValue({ id: 'custpage_marked', line: count, value: 'T' });
            paymentList.setSublistValue({ id: 'custpage_id_tran', line: count, value: guiaCargaDetails[j].internalid });
            break;
        }
    }}

    // Set the sublist values
    paymentList.setSublistValue({ id: 'custpage_num_id_document', line: count, value: busqueda1[i].id });
    paymentList.setSublistValue({ id: 'custpage_id_estatus', line: count, value: busqueda1[i].idestausguia });
    paymentList.setSublistValue({ id: 'custpage_estatus', line: count, value: busqueda1[i].estausguia });
    paymentList.setSublistValue({ id: 'custpage_num_document', line: count, value: busqueda1[i].tranid });
    paymentList.setSublistValue({ id: 'custpage_fecha_pedido', line: count, value: busqueda1[i].trandate });
    paymentList.setSublistValue({ id: 'custpage_id_ciudad', line: count, value: busqueda1[i].idestado });
    paymentList.setSublistValue({ id: 'custpage_ciudad', line: count, value: busqueda1[i].custbody_nso_kvn_state_ship });
    paymentList.setSublistValue({ id: 'custpage_id_cliente', line: count, value: busqueda1[i].entityid });
    paymentList.setSublistValue({ id: 'custpage_cliente', line: count, value: busqueda1[i].entityname });
    paymentList.setSublistValue({ id: 'custpage_unidad', line: count, value: busqueda1[i].custbody_krv_quantityorder });
    paymentList.setSublistValue({ id: 'custpage_total', line: count, value: parseFloat(busqueda1[i].total) });
    paymentList.setSublistValue({ id: 'custpage_pesobruto', line: count, value: busqueda1[i].custbody_krv_total_pesobruto });
    count++;
}}
   }catch( e ){log.error('ERROR: llenaSublista ', e ); }
  }

     
  function getSalesInvoices(salesid) {
       var salesOrderRecord = record.load({
            type: record.Type.SALES_ORDER,
            id: salesid });

        var invoiceData = [];
        var lineCount = salesOrderRecord.getLineCount({ sublistId: 'links' });
        for (var i = 0; i < lineCount; i++) {
            var linkType = salesOrderRecord.getSublistValue({ sublistId: 'links', fieldId: 'type', line: i });
            if (linkType == 'Factura de venta' || linkType == 'Invoice') {
                var facid = salesOrderRecord.getSublistValue({ sublistId: 'links', fieldId: 'id', line: i });
                var tranid = salesOrderRecord.getSublistValue({ sublistId: 'links', fieldId: 'tranid', line: i });
                invoiceData.push({
                    id: facid,
                    tranid: tranid});
            }
        }
    return invoiceData;
}

  function buscarFacturas(subsidiaria, formattedDatei, formattedDatef) {
    var searchObj = search.create({
        type: search.Type.SALES_ORDER, 
        filters: [
         ['subsidiary', 'anyof', subsidiaria],
         'AND',
         ['trandate', 'within', formattedDatei, formattedDatef],
          'AND',
         ['mainline', 'is', 'T'], 
         'AND',
         ['status', 'noneof', 'SalesOrd:A'], //excluir órdenes de venta anuladas 
         'AND',
          ['custbody_nat_guia_carga_est_ped', 'noneof', ['3', '4']]
         ],
        columns: [
            'internalid',
            'tranid', 
            'trandate', 
            'entity', 
            'currency', // Moneda
            'custbody_krv_eragreed', 
            'custbody_nso_kvn_state_ship', 
            'custbody_krv_quantityorder', 
            'custbody_krv_total_pesobruto',
            'custbody_print_total',
            'custbody_nat_guia_carga_est_ped'
        ]
    });

    var resultSet = searchObj.run(); 
    var results = []; 

    // Iterar sobre los resultados
    resultSet.each(function(result) {
        var id = result.getValue('internalid');
        var tranid = result.getValue('tranid');
        var trandate = result.getValue('trandate');
        var entityid = result.getValue('entity'); 
        var entityname = result.getText('entity'); // Obtener el nombre de la entidad
        var currency = result.getValue('currency'); // Obtener el valor del campo currency
        var currency2 = result.getText('currency'); // Obtener el valor del campo currency
        var custbody_krv_eragreed = result.getValue('custbody_krv_eragreed');
        var idestado = result.getValue('custbody_nso_kvn_state_ship');
        var custbody_nso_kvn_state_ship = result.getText('custbody_nso_kvn_state_ship');
        var custbody_krv_quantityorder = result.getValue('custbody_krv_quantityorder');
        var custbody_print_total = result.getValue('custbody_print_total');
        var numberValue = convertCurrencyToNumber(custbody_print_total);
        var custbody_krv_total_pesobruto = result.getValue('custbody_krv_total_pesobruto');
        var idestausguia = result.getValue('custbody_nat_guia_carga_est_ped');
        var estausguia = result.getText('custbody_nat_guia_carga_est_ped');
        
        // Validar si currency es igual a 1
        var total;
        if (currency == 1) {
            total = numberValue;
        } else {
            total = numberValue / custbody_krv_eragreed;
        }
      if (custbody_krv_total_pesobruto =='') {
        var custbody_krv_total_pesobruto = 0;
      }

        // Agregar el resultado al array
        results.push({
            id: id,
            tranid: tranid,
            trandate: trandate,
            entityid: entityid,
            entityname: entityname,
            currency: currency,
            currency2: currency2,
            custbody_krv_eragreed: custbody_krv_eragreed,
            idestado: idestado,
            custbody_nso_kvn_state_ship: custbody_nso_kvn_state_ship,
            custbody_krv_quantityorder: custbody_krv_quantityorder,
            total : total,
            custbody_print_total : custbody_print_total,
            numberValue :numberValue,
            custbody_krv_total_pesobruto: custbody_krv_total_pesobruto,
            idestausguia : idestausguia,
            estausguia : estausguia
        });

        // Continuar procesando más resultados si los hay
        return true;
    });

    // Devolver los resultados encontrados
    return results;
}

  function convertCurrencyToNumber(currencyString) {
    // Eliminar el símbolo de dólar y cualquier espacio en blanco
    var cleanedString = currencyString.replace(/[\$,]/g, '').trim();
    
    // Convertir la cadena limpia a un número
    var numberValue = parseFloat(cleanedString);
    
    return numberValue;
}

  function tabuladorDetalle(tabulador) {
    var searchObj = search.create({
        type: 'customrecord_nat_tab_d_', 
        filters: [
            ['custrecord_nat_tab_d_join', 'is', tabulador] 
        ],
        columns: [
            'internalid',
            'custrecord_nat_tab_d_dest' // Columna destino
        ]
    });

    var resultSet = searchObj.run(); 
    var results = []; 

    // Iterar sobre los resultados
    resultSet.each(function(result) {
        var id = result.getValue({ name: 'internalid' });
        var iddest = result.getValue({ name: 'custrecord_nat_tab_d_dest' });
        var dest = result.getText({ name: 'custrecord_nat_tab_d_dest' });

        // Agregar el resultado al array
        results.push({
            id: id,
            iddest :iddest,
            dest: dest
        });

        return true; // Continuar procesando más resultados si los hay
    });

    // Devolver los resultados encontrados
    return results;
}

  function tabuladorDetalle2(ruta) {
    var searchObj = search.create({
        type: 'customrecord_nat_tab_d_', 
        filters: [
            ['internalid', 'is', ruta], 
        ],
        columns: ['custrecord_nat_tab_d_amoutfle', 'custrecord_nat_tab_d_pesosop' ]
    });

    var resultSet = searchObj.run(); 
    var results = []; 

    // Iterar sobre los resultados
    resultSet.each(function(result) {
        var amount = result.getValue({ name: 'custrecord_nat_tab_d_amoutfle' });
        var peso  = result.getValue({ name: 'custrecord_nat_tab_d_pesosop' });

        // Agregar el resultado al array
        results.push({
            amount: amount,
            peso: peso
        });

        return true; // Continuar procesando más resultados si los hay
    });

    // Devolver los resultados encontrados
    return results;
}

  function iniciaProceso(context) {
    try {
        
        var subsidia = context.request.parameters.custpage_subsidiaria;
        var vendor = context.request.parameters.custpage_transporte;
        var fechai = context.request.parameters.custpage_fecha_despacho;
        var fechaf = context.request.parameters.custpage_fecha_despachof;
        var formatfechai =  parseDate(fechai);
        var formatfechaf =  parseDate(fechaf);
        var ruta   = context.request.parameters.custpage_ruta;
        var desvios  = context.request.parameters.custpage_desvios;
        var observaciones = context.request.parameters.custpage_observaciones;
        var chofer = context.request.parameters.custpage_conductor;
        var cedula = context.request.parameters.custpage_cedula;
        var camion = context.request.parameters.custpage_camion;
        var placa = context.request.parameters.custpage_placa;
        var peso = context.request.parameters.custpage_peso_ca;
        var totalfac = context.request.parameters.custpage_total_fac;
        var totalp = context.request.parameters.custpage_total_peso;
        var cancli = context.request.parameters.custpage_can_cliente;
        var costoxd = context.request.parameters.custpage_costo_destino;
        var costoxdes = context.request.parameters.custpage_costo_desvio;
        var costoA = context.request.parameters.custpage_costo_adicional;
        var costosO = context.request.parameters.custpage_otros_gastos;
        var valorfle = context.request.parameters.custpage_valor_flete;
        var valorflep = context.request.parameters.custpage_valor_flete_proc;
        var porcentajeSinSimbolo = valorflep.replace('%', '');
        var porcentaje = parseFloat(porcentajeSinSimbolo);
        var idguia  = context.request.parameters.custpage_id_guia;
        var numguia = context.request.parameters.custpage_num_guia; 

       var tamPag   = context.request.getLineCount( 'custpage_sublist_tran' );
       var tamPag2   = context.request.getLineCount( 'custpage_sublist_tran_select' );
       var contAux  = 0;
       var sublistData = [];
       var sublistData2 = [];
       var sublistData3 = [];

      for( var i = 0 ; i < tamPag ; i++){
         var check = context.request.getSublistValue( 'custpage_sublist_tran', 'custpage_marked', i ) ;
         var tranid = context.request.getSublistValue('custpage_sublist_tran', 'custpage_id_tran', i);
         if (check != 'T') {
           if (tranid){
              sublistData3.push({ tranid: tranid }); 
              continue; }
           continue;  }
             if (tranid){
               var tranid = context.request.getSublistValue('custpage_sublist_tran', 'custpage_id_tran', i);
               var iddoc = context.request.getSublistValue('custpage_sublist_tran', 'custpage_num_id_document', i);
               var numdoc = context.request.getSublistValue('custpage_sublist_tran', 'custpage_num_document', i);
               var fechap = context.request.getSublistValue('custpage_sublist_tran', 'custpage_fecha_pedido', i);
               var idciudad = context.request.getSublistValue('custpage_sublist_tran', 'custpage_id_ciudad', i);
               var ciudad = context.request.getSublistValue('custpage_sublist_tran', 'custpage_ciudad', i);
               var idcliente = context.request.getSublistValue('custpage_sublist_tran', 'custpage_id_cliente', i);
               var cliente = context.request.getSublistValue('custpage_sublist_tran', 'custpage_cliente', i);
               var caias = context.request.getSublistValue('custpage_sublist_tran', 'custpage_unidad', i);
               var totalamount = context.request.getSublistValue('custpage_sublist_tran', 'custpage_total', i);
               var totalpeso = context.request.getSublistValue('custpage_sublist_tran', 'custpage_pesobruto', i);
               var fechadesd = context.request.getSublistValue('custpage_sublist_tran', 'custpage_fechadesp', i);
               var fechaliq = context.request.getSublistValue('custpage_sublist_tran', 'custpage_fechaliq', i);
               var fac = context.request.getSublistValue('custpage_sublist_tran', 'custpage_fac', i);
             sublistData2.push({
              tranid: tranid,
              iddoc: iddoc,
              numDocument: numdoc,
              fechaPedido: fechap,
              idciudad: idciudad,
              ciudad: ciudad,
              idcliente: idcliente,
              cliente: cliente,
              cajas: cajas,
              total: totalamount,
              pesoBruto: totalpeso,
              fechadesd: fechadesd,
              fechaliq: fechaliq,
              idnumguia: parseInt(idguia),
              numguia : numguia,
              fac: fac}); }
             else if (!tranid){
            var iddoc = context.request.getSublistValue( 'custpage_sublist_tran', 'custpage_num_id_document', i ) ;
            var numdoc = context.request.getSublistValue( 'custpage_sublist_tran', 'custpage_num_document', i ) ;
            var fechap = context.request.getSublistValue( 'custpage_sublist_tran', 'custpage_fecha_pedido', i ) ;
            var idciudad = context.request.getSublistValue( 'custpage_sublist_tran', 'custpage_id_ciudad', i ) ;
            var ciudad = context.request.getSublistValue( 'custpage_sublist_tran', 'custpage_ciudad', i ) ;
            var idcliente = context.request.getSublistValue( 'custpage_sublist_tran', 'custpage_id_cliente', i ) ;
            var cliente = context.request.getSublistValue( 'custpage_sublist_tran', 'custpage_cliente', i ) ;
            var cajas = context.request.getSublistValue( 'custpage_sublist_tran', 'custpage_unidad', i ) ;
            var totalamount = context.request.getSublistValue( 'custpage_sublist_tran', 'custpage_total', i ) ;
            var totalpeso = context.request.getSublistValue( 'custpage_sublist_tran', 'custpage_pesobruto', i ) ;
        
           sublistData.push({
                iddoc : iddoc,
                numDocument: numdoc,
                fechaPedido: fechap,
                idciudad: idciudad,
                ciudad: ciudad,
                idcliente: idcliente,
                cliente: cliente,
                cajas: cajas,
                total: totalamount,
                pesoBruto: totalpeso
            });    
             }
        contAux ++;
      }
      log.debug( 'sublistData crea', sublistData );
      log.debug( 'sublistData2 actuali', sublistData2 );
      log.debug( 'sublistData3 eliminar', sublistData3 );
     if (!idguia){
    var registro = record.create( { type:'customrecord_nat_guia_carga' } );
    registro.setValue( { fieldId: 'custrecord_nat_guia_carga_sub',      value: subsidia } );
    registro.setValue( { fieldId: 'custrecord_nat_guia_carga_trasp',    value: vendor } );
    registro.setValue( { fieldId: 'custrecord_nat_guia_carga_fechai',   value: formatfechai } );
    registro.setValue( { fieldId: 'custrecord_nat_guia_carga_fechaf',   value: formatfechaf } );
    registro.setValue( { fieldId: 'custrecord_nat_guia_carga_ruta',     value: ruta } );
    registro.setValue( { fieldId: 'custrecord_nat_guia_carga_desvios',  value: desvios } );
    registro.setValue( { fieldId: 'custrecord_nat_guia_carga_obser',    value: observaciones } );
    registro.setValue( { fieldId: 'custrecord_nat_guia_carga_chofer',   value: chofer } );
    registro.setValue( { fieldId: 'custrecord_nat_guia_carga_ci',       value: cedula } );
    registro.setValue( { fieldId: 'custrecord_nat_guia_carga_veh',      value: camion } );
    registro.setValue( { fieldId: 'custrecord_nat_guia_carga_placa',    value: placa } );
    registro.setValue( { fieldId: 'custrecord_nat_guia_carga_peso_s',   value: peso } );
    registro.setValue( { fieldId: 'custrecord_nat_guia_carga_total_amount',    value: totalfac } );
    registro.setValue( { fieldId: 'custrecord_nat_guia_carga_total_peso',      value: totalp } );
    registro.setValue( { fieldId: 'custrecord_nat_guia_carga_can_cli',         value: cancli } );
    registro.setValue( { fieldId: 'custrecord_nat_guia_carga_costd',           value: costoxd } );
    registro.setValue( { fieldId: 'custrecord_nat_guia_cargacostxd',           value: costoxdes } );
    registro.setValue( { fieldId: 'custrecord_nat_guia_carga_costxda',         value: costoA } );
    registro.setValue( { fieldId: 'custrecord_nat_guia_carga_gastosa',         value: costosO } );
    registro.setValue( { fieldId: 'custrecord_nat_guia_carga_valor_flete',     value: valorfle } );
    registro.setValue( { fieldId: 'custrecord_nat_guia_carga_valor_fletep',    value: porcentaje } );
    registro.setValue( { fieldId: 'custrecord_nat_guia_carga_status',          value: 1 } );
    var idRegistro = registro.save();
    log.debug( 'idRegistro',idRegistro );

    var totalIteraciones = sublistData.length;
    for (var i = 0; i < totalIteraciones; i++) {
       var data = sublistData[i];
       try {
         var formatfechaPedido =  parseDate(data.fechaPedido);
       var guiaCargaRecord = record.create({ type: 'customrecord_nat_guia_carga_d',isDynamic: true});
       guiaCargaRecord.setValue({ fieldId: 'custrecord_nat_guia_carga_d_join', value: idRegistro });
       guiaCargaRecord.setValue({ fieldId: 'custrecord_nat_guia_carga_d_doc', value: data.iddoc });
       guiaCargaRecord.setValue({  fieldId: 'custrecord_nat_guia_carga_d_date', value: formatfechaPedido });
       guiaCargaRecord.setValue({ fieldId: 'custrecord_nat_guia_carga_d_city', value: data.idciudad });
       guiaCargaRecord.setValue({ fieldId: 'custrecord_nat_guia_carga_d_cli', value: data.idcliente });
       guiaCargaRecord.setValue({ fieldId: 'custrecord_nat_guia_carga_d_cajas', value: parseInt(data.cajas, 10) });
       guiaCargaRecord.setValue({ fieldId: 'custrecord_nat_guia_carga_d_amount', value: parseFloat(data.total).toFixed(2) });
       guiaCargaRecord.setValue({  fieldId: 'custrecord_nat_guia_carga_d_total_peso', value: parseFloat(data.pesoBruto) });
       var recordId = guiaCargaRecord.save();
       // Actualiza el valor de custbody_nat_guia_carga_est_ped a 2 en la orden de venta especificada
            var salesOrder = record.load({type: record.Type.SALES_ORDER,id: data.iddoc});
            salesOrder.setValue({ fieldId: 'custbody_nat_guia_carga_est_ped', value: 2 });
            var salesOrderId = salesOrder.save();
       log.debug('Registro creado con ID:', recordId);
       } catch (e) { log.error('Error al crear el registro:', e); }
    }
    } else {
       //pasos a realizar cuando ya existe la guia pendiente de aprobar y se edita
    var registro = record.load({ type: 'customrecord_nat_guia_carga', id: parseInt(idguia) });
    registro.setValue({ fieldId: 'custrecord_nat_guia_carga_sub', value: subsidia });
    registro.setValue({ fieldId: 'custrecord_nat_guia_carga_trasp', value: vendor });
    registro.setValue({ fieldId: 'custrecord_nat_guia_carga_fechai', value: formatfechai });
    registro.setValue({ fieldId: 'custrecord_nat_guia_carga_fechaf', value: formatfechaf });
    registro.setValue({ fieldId: 'custrecord_nat_guia_carga_ruta', value: ruta });
    registro.setValue({ fieldId: 'custrecord_nat_guia_carga_desvios', value: desvios });
    registro.setValue({ fieldId: 'custrecord_nat_guia_carga_obser', value: observaciones });
    registro.setValue({ fieldId: 'custrecord_nat_guia_carga_chofer', value: chofer });
    registro.setValue({ fieldId: 'custrecord_nat_guia_carga_ci', value: cedula });
    registro.setValue({ fieldId: 'custrecord_nat_guia_carga_veh', value: camion });
    registro.setValue({ fieldId: 'custrecord_nat_guia_carga_placa', value: placa });
    registro.setValue({ fieldId: 'custrecord_nat_guia_carga_peso_s', value: peso });
    registro.setValue({ fieldId: 'custrecord_nat_guia_carga_total_amount', value: totalfac });
    registro.setValue({ fieldId: 'custrecord_nat_guia_carga_total_peso', value: totalp });
    registro.setValue({ fieldId: 'custrecord_nat_guia_carga_can_cli', value: cancli });
    registro.setValue({ fieldId: 'custrecord_nat_guia_carga_costd', value: costoxd });
    registro.setValue({ fieldId: 'custrecord_nat_guia_cargacostxd', value: costoxdes });
    registro.setValue({ fieldId: 'custrecord_nat_guia_carga_costxda', value: costoA });
    registro.setValue({ fieldId: 'custrecord_nat_guia_carga_gastosa', value: costosO });
    registro.setValue({ fieldId: 'custrecord_nat_guia_carga_valor_flete', value: valorfle });
    registro.setValue({ fieldId: 'custrecord_nat_guia_carga_valor_fletep', value: porcentaje });
    if (!numguia){
      registro.setValue({ fieldId: 'custrecord_nat_guia_carga_status', value: 1 });
      }else {
       registro.setValue({ fieldId: 'custrecord_nat_guia_carga_status', value: 3 });
      }
    
    var idRegistro = registro.save();
    log.debug('idRegistro', idRegistro);
        //Agregar nuevas ODV
       var totalIteraciones = sublistData.length;
       for (var i = 0; i < totalIteraciones; i++) {
         var data = sublistData[i];
         try {
           var formatfechaPedido =  parseDate(data.fechaPedido);
         var guiaCargaRecord = record.create({ type: 'customrecord_nat_guia_carga_d',isDynamic: true});
         guiaCargaRecord.setValue({ fieldId: 'custrecord_nat_guia_carga_d_join', value: idRegistro });
         guiaCargaRecord.setValue({ fieldId: 'custrecord_nat_guia_carga_d_doc', value: data.iddoc });
         guiaCargaRecord.setValue({  fieldId: 'custrecord_nat_guia_carga_d_date', value: formatfechaPedido });
         guiaCargaRecord.setValue({ fieldId: 'custrecord_nat_guia_carga_d_city', value: data.idciudad });
         guiaCargaRecord.setValue({ fieldId: 'custrecord_nat_guia_carga_d_cli', value: data.idcliente });
         guiaCargaRecord.setValue({ fieldId: 'custrecord_nat_guia_carga_d_cajas', value: parseInt(data.cajas, 10) });
         guiaCargaRecord.setValue({ fieldId: 'custrecord_nat_guia_carga_d_amount', value: parseFloat(data.total).toFixed(2) });
         guiaCargaRecord.setValue({  fieldId: 'custrecord_nat_guia_carga_d_total_peso', value: parseFloat(data.pesoBruto) });
         var recordId = guiaCargaRecord.save();
         // Actualiza el valor de custbody_nat_guia_carga_est_ped a 2 en la orden de venta especificada
            var salesOrder = record.load({type: record.Type.SALES_ORDER,id: data.iddoc});
            salesOrder.setValue({ fieldId: 'custbody_nat_guia_carga_est_ped', value: 2 });
            var salesOrderId = salesOrder.save();
         log.debug('Registro creado con ID:', recordId);
        } catch (e) { log.error('Error al crear el registro:', e); }
      }
       
      //Actualizar ODV
      var totalIteraciones2 = sublistData2.length;
       for (var k = 0; k < totalIteraciones2; k++) {
    var data2 = sublistData2[k];
    try {
        var formatfechadesd = parseDate(data2.fechadesd);
        var formatfechaliq = parseDate(data2.fechaliq);
        var guiaCargaRecord2 = record.load({ type: 'customrecord_nat_guia_carga_d', id: data2.tranid });
        guiaCargaRecord2.setValue({ fieldId: 'custrecord_nat_guia_carga_d_fechadesp', value: formatfechadesd  });
        guiaCargaRecord2.setValue({ fieldId: 'custrecord_nat_guia_carga_d_fechaliq', value: formatfechaliq });
        var recordId2 = guiaCargaRecord2.save();
        var numguia = data2.numguia;
        // Actualiza el valor de custbody_nat_guia_carga_est_ped a 2 en la orden de venta especificada
        if(data2.numguia){
          var salesOrder2 = record.load({ type: record.Type.SALES_ORDER, id: data2.iddoc });
        salesOrder2.setValue({ fieldId: 'custbody_nat_guia_carga_est_ped', value: 4 });
        salesOrder2.setValue({ fieldId: 'custbody_nat_guia_carga_doc', value: data2.idnumguia });
        var salesOrderId2 = salesOrder2.save();
        log.debug('Registro actualizado con ID:', salesOrderId2);
        var factura = record.load({ type: 'invoice', id: data2.fac });
        factura.setValue({ fieldId: 'custbody_krv_deliverydate', value: formatfechadesd  });//fecha despacho
        factura.setValue({ fieldId: 'custbody_krv_settlementdate', value: formatfechaliq });//fecha liquidacion
        var facturaId2 = factura.save();
        log.debug('Registro actualizado con facturaId2:', facturaId2);
        }else {
        var salesOrder2 = record.load({ type: record.Type.SALES_ORDER, id: data2.iddoc });
        salesOrder2.setValue({ fieldId: 'custbody_nat_guia_carga_est_ped', value: 2 });
        var salesOrderId2 = salesOrder2.save();
        log.debug('Registro actualizado con ID2:', salesOrderId2);
        }
        
    } catch (e) { 
        log.error('Error al actualizar el registro:', e); 
    }
}
       
       //ELiminar  ODV que se destiltan
       var totalIteraciones3 = sublistData3.length;
       for (var l = 0; l < totalIteraciones3; l++) {
           var tranid = sublistData3[l].tranid;
           try {
           // Cargar el registro 
           var guiaCargaRecord3 = record.load({ type: 'customrecord_nat_guia_carga_d', id: tranid });
           var docValue = guiaCargaRecord3.getValue({ fieldId: 'custrecord_nat_guia_carga_d_doc' });
            // Actualiza el valor de custbody_nat_guia_carga_est_ped a 1 en la orden de venta especificada
            var salesOrder3 = record.load({ type: record.Type.SALES_ORDER, id: docValue });
            salesOrder3.setValue({ fieldId: 'custbody_nat_guia_carga_est_ped', value: 1 });
            var salesOrderId3 = salesOrder3.save();
            log.debug('Registro ODV actualizado a 1 por delete:', salesOrderId3);
           // Eliminar el registro
            record.delete({ type: 'customrecord_nat_guia_carga_d', id: tranid });
           log.debug('Registro eliminado con ID:', tranid);
         } catch (e) { log.error('Error al eliminar el registro con ID ' + tranid, e); }
       }
      
    
    }
      redirect.toRecord( { id: idRegistro, type: 'customrecord_nat_guia_carga' } );
    }catch( e ){
      log.error( 'Error en iniciaProceso:', e );
    redirect.toSuitelet( { scriptId: 'customscript_nat_guia_despacho_ss' , deploymentId: 'customdeploy_nat_guia_despacho_ss', parameters: { error: (e.message) ? e.message : ( e.name ) ? e.name : e } });}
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

  function parseDate(dateString) {
    var parts = dateString.split('/');
    var day = parseInt(parts[0], 10);
    var month = parseInt(parts[1], 10) - 1; // Los meses en JavaScript van de 0 a 11.
    var year = parseInt(parts[2], 10);
    
    var dateObj = new Date(year, month, day, 0, 6); // Establecer la hora a 00:06
    dateObj.setHours(dateObj.getHours());
    
    return dateObj;
}

  const getDataGroup = function (gpoPayment){  
        var dataGroup = {};
        dataGroup.idGpo         = gpoPayment.id;
        dataGroup.subsidiaria   = gpoPayment.getValue({ fieldId: 'custrecord_nat_guia_carga_sub' });
        dataGroup.vendor        = gpoPayment.getValue({ fieldId: 'custrecord_nat_guia_carga_trasp' });
        dataGroup.fechai        = gpoPayment.getValue({ fieldId: 'custrecord_nat_guia_carga_fechai' });
        dataGroup.fechaf        = gpoPayment.getValue({ fieldId: 'custrecord_nat_guia_carga_fechaf' });
        dataGroup.numguia       = gpoPayment.getValue({ fieldId: 'custrecord_nat_guia_carga_num_guia' });
        dataGroup.status        = gpoPayment.getValue({ fieldId: 'custrecord_nat_guia_carga_status' });
        dataGroup.statustex     = gpoPayment.getText({ fieldId: 'custrecord_nat_guia_carga_status' });
        dataGroup.ruta          = gpoPayment.getValue({ fieldId: 'custrecord_nat_guia_carga_ruta' });
        dataGroup.desvios       = gpoPayment.getValue({ fieldId: 'custrecord_nat_guia_carga_desvios' });
        dataGroup.observacion   = gpoPayment.getValue({ fieldId: 'custrecord_nat_guia_carga_obser' });
        dataGroup.chofer        = gpoPayment.getValue({ fieldId: 'custrecord_nat_guia_carga_chofer' });
        dataGroup.cedula        = gpoPayment.getValue({ fieldId: 'custrecord_nat_guia_carga_ci' });
        dataGroup.vehiculo      = gpoPayment.getValue({ fieldId: 'custrecord_nat_guia_carga_veh' });
        dataGroup.placa         = gpoPayment.getValue({ fieldId: 'custrecord_nat_guia_carga_placa' });
        dataGroup.pesoc         = gpoPayment.getValue({ fieldId: 'custrecord_nat_guia_carga_peso_s' });
        dataGroup.totalamount   = gpoPayment.getValue({ fieldId: 'custrecord_nat_guia_carga_total_amount' });
        dataGroup.totalpeso     = gpoPayment.getValue({ fieldId: 'custrecord_nat_guia_carga_total_peso' });
        dataGroup.cancli        = gpoPayment.getValue({ fieldId: 'custrecord_nat_guia_carga_can_cli' });
        dataGroup.costod        = gpoPayment.getValue({ fieldId: 'custrecord_nat_guia_carga_costd' });
        dataGroup.costoxd       = gpoPayment.getValue({ fieldId: 'custrecord_nat_guia_cargacostxd' });
        dataGroup.costodA       = gpoPayment.getValue({ fieldId: 'custrecord_nat_guia_carga_costxda' });
        dataGroup.gastosO       = gpoPayment.getValue({ fieldId: 'custrecord_nat_guia_carga_gastosa' });
        dataGroup.valorflete    = gpoPayment.getValue({ fieldId: 'custrecord_nat_guia_carga_valor_flete' });
        dataGroup.valorfletep   = gpoPayment.getValue({ fieldId: 'custrecord_nat_guia_carga_valor_fletep' });
        log.audit('dataGroup', dataGroup);
        return dataGroup;
    };

  function getGuiaCargaDetails(gpoPaymentID) {
    var resultsArray = [];

    var searchResults = search.create({
        type: 'customrecord_nat_guia_carga_d',
        filters: [
            ['custrecord_nat_guia_carga_d_join', 'is', gpoPaymentID]
        ],
        columns: [
            'internalid',
            'custrecord_nat_guia_carga_d_doc',
            'custrecord_nat_guia_carga_d_date',
            'custrecord_nat_guia_carga_d_city',
            'custrecord_nat_guia_carga_d_cli',
            'custrecord_nat_guia_carga_d_cajas',
            'custrecord_nat_guia_carga_d_amount',
            'custrecord_nat_guia_carga_d_total_peso'
        ]
    }).run();

    searchResults.each(function(result) {
        resultsArray.push({
            internalid: result.getValue('internalid'),
            iddoc: result.getValue('custrecord_nat_guia_carga_d_doc'),
            doc: result.getText('custrecord_nat_guia_carga_d_doc'),
            date: result.getValue('custrecord_nat_guia_carga_d_date'),
            idcity: result.getValue('custrecord_nat_guia_carga_d_city'),
            city: result.getText('custrecord_nat_guia_carga_d_city'),
            idclient: result.getValue('custrecord_nat_guia_carga_d_cli'),
            client: result.getText('custrecord_nat_guia_carga_d_cli'),
            boxes: result.getValue('custrecord_nat_guia_carga_d_cajas'),
            amount: result.getValue('custrecord_nat_guia_carga_d_amount'),
            totalWeight: result.getValue('custrecord_nat_guia_carga_d_total_peso')
        });
        return true; // Para continuar con la iteración
    });

    return resultsArray;
}


    return {
        onRequest: onRequest
    };

});
