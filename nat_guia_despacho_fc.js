/**
 * @NApiVersion 2.0
 * @NScriptType ClientScript
 * @NModuleScope Public
 * @Autor AF
 * @Company Naturalyst
 * @Name NAT | GUIA DESPACHO | FC
 * @ScriptName: nat_guia_despacho_fc.js
 * idScript: customscript_nat_guia_despacho_fc.js
 * idDeploy: customdeploy_nat_guia_despacho_fc.js
 */

define(['N/currentRecord', 'N/runtime', 'N/search', 'N/record', 'N/url', 'N/ui/message', 'N/format'], 
    function(currentRecord, runtime, search, record, url, uimessage, format) {

    var language = runtime.getCurrentUser().getPreference({ name: 'LANGUAGE' });
    var len = language.split('_')[0];
    const costos = [
    {
        id: '7',
        porCost: 10,
        cant: 4,
        amount: 5
    },
    {
        id: '5',
        porCost: 15,
        cant: 3,
        amount: 7
    }];

     custpage_sublist_tranMarkAll  = function( mark ) {

        var registro = currentRecord.get();
        var tamReg   = registro.getLineCount({ sublistId: 'custpage_sublist_tran' });
        if (mark) {
            for (var i = 0; i < tamReg; i++) {
                registro.selectLine({ sublistId: 'custpage_sublist_tran', line: i });
                registro.setCurrentSublistValue({ sublistId: 'custpage_sublist_tran', fieldId: 'custpage_marked', value: true });

            }
        } else {
            for (var i = 0; i < tamReg; i++) {
                registro.selectLine({ sublistId: 'custpage_sublist_tran', line: i });
                registro.setCurrentSublistValue({ sublistId: 'custpage_sublist_tran', fieldId: 'custpage_marked', value: false });
                registro.setValue( { fieldId: 'custpage_total_peso', value: 0.00  } );
                registro.setValue( { fieldId: 'custpage_total_fac', value: 0.00  } );
            }
        }
    };

    function fieldChanged(context) {
        var currentRecord = context.currentRecord;
        var sublistName      = context.sublistId;
        var sublistFieldName = context.fieldId;
        var line             = context.line;

        var subsidiaria = currentRecord.getValue({ fieldId: 'custpage_subsidiaria' }) || null;
        var vendor = currentRecord.getValue({ fieldId: 'custpage_transporte' }) || null;
        var fechai = currentRecord.getValue({ fieldId: 'custpage_fecha_despacho' }) || null;
        var fechaf = currentRecord.getValue({ fieldId: 'custpage_fecha_despachof' }) || null;
        var ruta  = currentRecord.getValue({ fieldId: 'custpage_ruta' }) || null;
        var numguia = currentRecord.getValue({ fieldId: 'custpage_num_guia' }) || null;

        try {
        if (sublistFieldName === 'custpage_subsidiaria') {
                var urlSuitelet = url.resolveScript({
                    scriptId: 'customscript_nat_guia_despacho_ss',
                    deploymentId: 'customdeploy_nat_guia_despacho_ss',
                    returnExternalUrl: false,
                    params: {
                        subsidiaria: subsidiaria,
                        vendor : vendor,
                        fechai: fechai,
                        fechaf: fechaf
                    }
                });
                window.ischanged = false;
                window.location = urlSuitelet;
            }
        if (sublistFieldName === 'custpage_transporte') {
                var urlSuitelet = url.resolveScript({
                    scriptId: 'customscript_nat_guia_despacho_ss',
                    deploymentId: 'customdeploy_nat_guia_despacho_ss',
                    returnExternalUrl: false,
                    params: {
                        subsidiaria: subsidiaria,
                        vendor : vendor,
                        fechai: fechai,
                        fechaf: fechaf
                    }
                });
                window.ischanged = false;
                window.location = urlSuitelet;
            }
        if (sublistName == 'custpage_sublist_tran' &&  ( sublistFieldName == 'custpage_marked' ) && !numguia ){

                    var tam            = currentRecord.getLineCount( { sublistId: 'custpage_sublist_tran' } );
                    var acom           = 0;
                    var cantidadTotal  = 0;
                    var montoTotal     = 0;
                    var clientes = [];

                    for( var i = 0; i < tam; i++ ){

                        var check  = currentRecord.getSublistValue( { sublistId: 'custpage_sublist_tran', line: i, fieldId: 'custpage_marked' } ) || false;

                        if( check == false ){  continue; }

                        cantidadTotal += parseFloat( currentRecord.getSublistValue( { sublistId: 'custpage_sublist_tran', line: i, fieldId: 'custpage_pesobruto' } ) || 0 );
                        montoTotal    += parseFloat( currentRecord.getSublistValue( { sublistId: 'custpage_sublist_tran', line: i, fieldId: 'custpage_total' } ) || 0 );
                        var cliente = currentRecord.getSublistValue({ sublistId: 'custpage_sublist_tran', line: i, fieldId: 'custpage_cliente' }) || '';
                        if (cliente) { clientes.push(cliente);  }
                         acom ++;
                     } 
          
                  var clientesUnicos = Array.from(new Set(clientes));
                  currentRecord.setValue({ fieldId: 'custpage_can_cliente', value: clientesUnicos.length });
                  currentRecord.setValue( { fieldId: 'custpage_total_peso', value: cantidadTotal.toFixed(2)  } );
                  currentRecord.setValue( { fieldId: 'custpage_total_fac', value: montoTotal.toFixed(2)  } );

                }
        if (sublistFieldName == 'custpage_conductor') {
             var chofer = currentRecord.getValue({ fieldId: 'custpage_conductor' }) || null;
             if (chofer) {
               var cho = buscarchofer(chofer);
               if (cho !== null) {
                currentRecord.setValue({ fieldId: 'custpage_cedula', value: cho.cino });
               }
             }
          }  
        if (sublistFieldName == 'custpage_camion') {
           var vehiculo = currentRecord.getValue({ fieldId: 'custpage_camion' }) || null;
           if (vehiculo) {
             var veh = buscarCamion(vehiculo);
             var veh2 = tabuladorDpeso(vendor, ruta);
             if (veh !== null) {
              currentRecord.setValue({ fieldId: 'custpage_placa', value: veh.plates });
             }
             if (veh2 !== null) {
              currentRecord.setValue({ fieldId: 'custpage_peso_ca', value: parseFloat(veh2) });
             }
          }
       }
        if (sublistFieldName == 'custpage_ruta') {
          var ruta = currentRecord.getValue({ fieldId: 'custpage_ruta' }) || null;
          var vendor = currentRecord.getValue({ fieldId: 'custpage_transporte' }) || null;
          if (ruta) {
            var tabd = tabuladorDetalle(ruta, vendor);
            if (tabd !== null) {
              var amount = tabd[0].amount;
              currentRecord.setValue({ fieldId: 'custpage_costo_destino', value: parseFloat(amount) });
            } else {currentRecord.setValue({ fieldId: 'custpage_costo_destino', value: 0.00 });}
          } else {currentRecord.setValue({ fieldId: 'custpage_costo_destino', value: 0.00 });}
          } 
        if (sublistFieldName == 'custpage_costo_destino' || sublistFieldName == 'custpage_costo_desvio' ||sublistFieldName == 'custpage_costo_adicional' || sublistFieldName == 'custpage_otros_gastos' ){
          var cosd = currentRecord.getValue({ fieldId: 'custpage_costo_destino' }) || null;
          var cosxd = currentRecord.getValue({ fieldId: 'custpage_costo_desvio' }) || null;
          var cosA = currentRecord.getValue({ fieldId: 'custpage_costo_adicional' }) || null;
          var cosO = currentRecord.getValue({ fieldId: 'custpage_otros_gastos' }) || null;
          resul = cosd + cosxd + cosA  +  cosO;
           currentRecord.setValue({ fieldId: 'custpage_valor_flete', value: parseFloat(resul).toFixed(2)});
          
        }
        if (sublistFieldName == 'custpage_can_cliente' && !numguia ) {
           var cant = currentRecord.getValue({ fieldId: 'custpage_can_cliente' }) || null;
           var resul = 0;
           var costo = buscarCostoPorId(subsidiaria);
             if (costo) {
                var costcan = costo.cant;
                var costamount = costo.amount;
                if (cant > costcan) {
                   var resul = (cant - costcan) * costamount;
                   currentRecord.setValue({ fieldId: 'custpage_costo_adicional', value: resul });
                }  else {currentRecord.setValue({ fieldId: 'custpage_costo_adicional', value: 0.00 }); }
            }
        }
        if (sublistFieldName == 'custpage_desvios'  && !numguia) {
          var desv = currentRecord.getValue({ fieldId: 'custpage_desvios' }) || null;
          var resul2 = 0;
          var cost = currentRecord.getValue({ fieldId: 'custpage_costo_destino' }) || null;
          var costo = buscarCostoPorId(subsidiaria);
          if (costo) {
           var costpro = costo.porCost;
            if (desv > 0) {
              var resul2 = (cost * (costpro / 100)) * desv;
              currentRecord.setValue({ fieldId: 'custpage_costo_desvio', value: parseFloat(resul2).toFixed(2) });
            } else {currentRecord.setValue({ fieldId: 'custpage_costo_desvio', value: 0.00 });}
          }
        }
        if (sublistFieldName == 'custpage_total_peso' && !numguia ){
          var pesot  = currentRecord.getValue({ fieldId: 'custpage_total_peso' }) || null;
          var pesoc  = currentRecord.getValue({ fieldId: 'custpage_peso_ca' }) || null;
          if (pesoc > 0){
            if (pesot >= pesoc) {
             uimessage.create( { type: uimessage.Type.WARNING ,
                        title:  ( len == 'es' ) ? 'Limite peso': 'Limit weight',
                        message:  ( len == 'es' ) ?'El vehículo ha sobrepasado el peso límite': 'The vehicle has exceeded the weight limit'
                    } ).show( { duration: 5000  } );
                    return false;
            } 
          }
          
        }
        if (sublistFieldName ==  'custpage_valor_flete' ||  sublistFieldName ==  'custpage_total_fac' ) {
          var vfle = currentRecord.getValue({ fieldId: 'custpage_valor_flete' }) || null;
          var vtf = currentRecord.getValue({ fieldId: 'custpage_total_fac' }) || null;
          if ( vfle > 0 && vtf > 0) {
            var res = vfle / vtf;
            currentRecord.setValue({ fieldId: 'custpage_valor_flete_proc', value: parseFloat(res).toFixed(2) })
          } else {currentRecord.setValue({ fieldId: 'custpage_valor_flete_proc', value: 0.00 })}
        }
        if (sublistFieldName == 'custpage_valor_flete_proc' && !numguia) {
            var porcentaje = currentRecord.getValue({ fieldId: 'custpage_valor_flete_proc' });
            if (porcentaje >= 4) {
               uimessage.create( { type: uimessage.Type.WARNING ,
                        title:  ( len == 'es' ) ? 'Porcentaje de flete': 'Freight percentage',
                        message:  ( len == 'es' ) ?'El porcentaje es superior a lo permitido': 'The percentage is higher than allowed'
                    } ).show( { duration: 5000  } );
                    return false;
            } else if ( porcentaje <= 4 && porcentaje > 0){
                uimessage.create( { type: uimessage.Type.CONFIRMATION ,
                        title:  ( len == 'es' ) ? 'Porcentaje de flete': 'Freight percentage',
                        message:  ( len == 'es' ) ?'El porcentaje esta dentro de lo permitido': 'The percentage is within what is allowed'
                    } ).show( { duration: 5000  } );
                    return false;
            }
        }        
        } catch (e) {
            console.log('ERROR fieldChangedFiltro ' + e);
        }
    }

     function pageInit(context) {
        
    }

    function saveRecord(context) {
        try{
                var currentRecord = context.currentRecord;
                log.debug('currentRecord',currentRecord);
                
                return true;
            }catch( e ){
                console.log( 'ERROR saveRecord ' + e );
            }
    }

    function buscarCamion(camionId) {
    var searchObj = search.create({
        type: 'customrecord_krv_truck', // Tipo de registro a buscar
        filters: [
            ['internalid', 'is', camionId] // Filtrar por el ID del camión específico
        ],
        columns: ['internalid', 'name', 'custrecord_krv_plates'] // Columnas a recuperar
    });

    var resultSet = searchObj.run(); // Ejecutar la búsqueda
    var camion = null; // Variable para almacenar el camión encontrado

    // Iterar sobre los resultados
    resultSet.each(function(result) {
        camion = {
            id: result.getValue({ name: 'internalid' }),
            name: result.getValue({ name: 'name' }),
            plates: result.getValue({ name: 'custrecord_krv_plates' })
        };
        return false; // Terminar el bucle ya que solo buscamos un camión
    });

    // Devolver el camión encontrado
    return camion;
}

    function buscarchofer(choferId) {
    var searchObj = search.create({
        type: 'customrecord_krv_transportista', // Tipo de registro a buscar
        filters: [
            ['internalid', 'is', choferId] // Filtrar por el ID del chofer específico
        ],
        columns: ['internalid', 'name', 'custrecord_krv_cino'] // Columnas a recuperar
    });

    var resultSet = searchObj.run(); // Ejecutar la búsqueda
    var chofer = null; // Variable para almacenar el chofer encontrado

    // Iterar sobre los resultados
    resultSet.each(function(result) {
        chofer = {
            id: result.getValue({ name: 'internalid' }),
            name: result.getValue({ name: 'name' }),
            cino: result.getValue({ name: 'custrecord_krv_cino' })
        };
        return false; // Terminar el bucle ya que solo buscamos un chofer
    });

    // Devolver el chofer encontrado
    return chofer;
}

    function tabuladorDetalle(ruta, vendor) {
    var searchObj = search.create({
        type: 'customrecord_nat_tab_d_', // Tipo de registro a buscar
        filters: [
            ['custrecord_nat_tab_d_dest', 'is', ruta], 
             "AND",
            ['custrecord_nat_tab_d_join', 'is', vendor]
        ],
        columns: ['custrecord_nat_tab_d_amoutfle', 'custrecord_nat_tab_d_pesosop' ]
    });

    var resultSet = searchObj.run(); // Ejecutar la búsqueda
    var results = []; // Array para almacenar los resultados

    // Iterar sobre los resultados
    resultSet.each(function(result) {
        var amount = result.getValue({ name: 'custrecord_nat_tab_d_amoutfle' });

        // Agregar el resultado al array
        results.push({
            amount: amount
        });

        return true; // Continuar procesando más resultados si los hay
    });

    // Devolver los resultados encontrados
    return results;
}

    function tabuladorDpeso(vendor , ruta) {
    var searchObj = search.create({
        type: 'customrecord_nat_tab_d_', // Tipo de registro a buscar
        filters: [
            ['custrecord_nat_tab_d_dest', 'is', ruta], 
             "AND",
            ['custrecord_nat_tab_d_join', 'is', vendor]
        ],
        columns: ['custrecord_nat_tab_d_pesosop']
    });

    var resultSet = searchObj.run(); // Ejecutar la búsqueda
    var peso = null; // Variable para almacenar el peso encontrado

    // Iterar sobre los resultados
    resultSet.each(function(result) {
        peso = result.getValue({ name: 'custrecord_nat_tab_d_pesosop' });
        return false; // Terminar el bucle ya que solo buscamos un resultado
    });

    // Devolver el peso encontrado o null si no se encontró nada
    return peso;
}

    function buscarCostoPorId(id) {
    for (var i = 0; i < costos.length; i++) {
        if (costos[i].id === id) {
            return costos[i];
        }
    }
    return null; 
}

    function botonAprobar( identificador ) {

            var output = url.resolveScript( { scriptId: 'customscript_nat_guia_despacho_ss_ar', deploymentId: 'customdeploy_nat_guia_despacho_ss_ar',
                returnExternalUrl: false, params: { identificador: identificador, tipo: 'aprobar' } } );
            window.ischanged = false;
            window.location  = output;
        }

   function botonRechazar( identificador ) {
     var output = url.resolveScript( { scriptId: 'customscript_nat_guia_despacho_ss_ar', deploymentId: 'customdeploy_nat_guia_despacho_ss_ar',
       returnExternalUrl: false, params: { identificador: identificador, tipo: 'rechazar' } } );
            window.ischanged = false;
            window.location  = output;
           
    }

  function botonimpres( identificador ) {
     var output = url.resolveScript( { scriptId: 'customscript_nat_guia_despacho_ss_ar', deploymentId: 'customdeploy_nat_guia_despacho_ss_ar',
       returnExternalUrl: false, params: { identificador: identificador, tipo: 'imprimir' } } );
            window.ischanged = false;
            window.location  = output;
           
    }
    function botonimpres2( identificador ) {
     var output = url.resolveScript( { scriptId: 'customscript_nat_guia_despacho_ss_ar', deploymentId: 'customdeploy_nat_guia_despacho_ss_ar',
       returnExternalUrl: false, params: { identificador: identificador, tipo: 'imprimir2' } } );
            window.ischanged = false;
            window.location  = output;
           
    }
  function botonliq( identificador ) {
     var output = url.resolveScript( { scriptId: 'customscript_nat_guia_despacho_ss', deploymentId: 'customdeploy_nat_guia_despacho_ss',
       returnExternalUrl: false, params: { idGpo: identificador } } );
            window.ischanged = false;
            window.location  = output;
           
    }

    return {
        fieldChanged   : fieldChanged,
        pageInit       : pageInit,
        botonRechazar  : botonRechazar,
        botonAprobar   : botonAprobar,
        botonimpres    : botonimpres,
        botonimpres2   : botonimpres2,
        botonliq       : botonliq,
        saveRecord     : saveRecord
    }
});
