/**
 * @NApiVersion 2.x
 * @NScriptType Suitelet
 * @NModuleScope Public
 * @Autor AF
 * @Company Naturalyst
 * @Name NAT | Disponivilizas ODV
 * @ScriptName: nat_dispo_odv_fs.js
 */
define(['N/ui/serverWidget', 'N/record'], function (serverWidget, record) {

    function onRequest(context) {
        if (context.request.method === 'GET') {
            try{
                var form = showform( context );
            } catch( e ){ log.error( 'Error en onRequest GET', e );}
        } else if ( context.request.method == 'POST' ) {
            try{
                iniciaProceso( context );
            } catch( e ){ log.error( 'Error en onRequest POST', e ); }
        }
    }

    function showform (context){
          // Obtener los parámetros de la URL
          var estid = context.request.parameters.datosEstimacion;
          log.debug('result es fs',estid);
          var estimacion = buscar(estid);
          var lineItems = estimacion.lineItems;
          // Crear el formulario
          var form = serverWidget.createForm({ title: 'Detalle de Estimación' });
          var divip  = form.addFieldGroup( { id:'filtros', label:'Filtros' } );
          var divm  = form.addFieldGroup( { id:'idcurrency', label:'Moneda' } );
          var divcb  = form.addFieldGroup( { id:'icshipbill', label:'Ship & Bill' } );
          var divc = form.addFieldGroup( { id:'idclasificacion', label:'Clasificacion' } );
  
          // Agregar campos de la cabecera
          var flpid = form.addField({ id: 'custpage_idest', type: serverWidget.FieldType.INTEGER,  label: 'ID', container:'filtros' })
          
          var flpnum = form.addField({ id: 'custpage_estimate_n', type: serverWidget.FieldType.TEXT, label: 'Nº de Estimación', container:'filtros' })
  
          var flpcus = form.addField({ id: 'custpage_customer',  type: serverWidget.FieldType.SELECT, label: 'Cliente',source:'Customer', container:'filtros'  })
  
          var flprif = form.addField({ id: 'custpage_rif', type: serverWidget.FieldType.TEXT, label: 'RIF', container:'filtros' })
  
          var flpdate = form.addField({  id: 'custpage_date', type: serverWidget.FieldType.DATE, label: 'Fecha', container:'filtros'   })
  
          var flpserie = form.addField({ id: 'custpage_series_control', type: serverWidget.FieldType.SELECT, label: 'Serie',  source:'customrecord_nslv_serienrocontrol', container:'filtros' })
  
          var flpcurr = form.addField({  id: 'custpage_currency', type: serverWidget.FieldType.SELECT,  label: 'Moneda' ,  source:'currency', container:'idcurrency'  })
          var flpidbadd = form.addField({  id: 'custpage_idbilladdress',  type: serverWidget.FieldType.TEXT, label: 'ID Dirección de Facturación' , container:'icshipbill'  })
          var flpbadd = form.addField({  id: 'custpage_billaddress',  type: serverWidget.FieldType.TEXT, label: 'Dirección de Facturación' , container:'icshipbill'  })
          var flpidsadd = form.addField({  id: 'custpage_idshipaddress',  type: serverWidget.FieldType.TEXT, label: 'Id Dirección de Envío'  , container:'icshipbill'  })
          var flpsadd = form.addField({  id: 'custpage_shipaddress',  type: serverWidget.FieldType.TEXT, label: 'Dirección de Envío'  , container:'icshipbill'  })
  
          var flpsub = form.addField({   id: 'custpage_subsidiary',   type: serverWidget.FieldType.SELECT, label: 'Subsidiaria' ,  source:'subsidiary', container:'idclasificacion'  })
  
          var flploc = form.addField({ id: 'custpage_location',     type: serverWidget.FieldType.SELECT, label: 'Ubicación' ,  source:'location', container:'idclasificacion' })
      
          flpid.defaultValue = estimacion.estimateId;
          flpnum.defaultValue = estimacion.tranid;
          flpcus.defaultValue = estimacion.idcust;
          flprif.defaultValue = estimacion.rif;
          flpdate.defaultValue = estimacion.date;
          flpserie.defaultValue = estimacion.serieControl;
          flpcurr.defaultValue = estimacion.currency;
          flpidbadd.defaultValue = estimacion.idbill;
          flpbadd.defaultValue = estimacion.billAddress;
          flpidsadd.defaultValue = estimacion.idship;
          flpsadd.defaultValue = estimacion.shipAddress;
          flpsub.defaultValue =  estimacion.subsidiary;
          flploc.defaultValue = estimacion.location;
     
          // Crear una sublista para las líneas de la estimación
          var sublist = form.addSublist({ id: 'custpage_item_list',   type: serverWidget.SublistType.INLINEEDITOR, label: 'Líneas de Artículos'   });
          // Agregar columnas a la sublista
         var flpsubitem = sublist.addField({ id: 'custpage_item', type: serverWidget.FieldType.INTEGER, label: 'Item',displayType: serverWidget.FieldDisplayType.HIDDEN  });
         var flpsubitemd =sublist.addField({ id: 'custpage_item_display',  type: serverWidget.FieldType.TEXT, label: 'Item Display'     });
         var flpsubqua = sublist.addField({ id: 'custpage_quantity', type: serverWidget.FieldType.INTEGER,   label: 'Cantidad EST'  });
         var flpsubcanodv =   sublist.addField({ id: 'custpage_nat_can_odv',  type: serverWidget.FieldType.INTEGER,  label: 'Can ODV'   });
         var flpsubcanrec= sublist.addField({ id: 'custpage_nat_can_rec_odv',  type: serverWidget.FieldType.INTEGER,  label: 'Can Rec. ODV'  });
         var flpsubcanemp = sublist.addField({ id: 'custpage_nat_can_emp_odv',  type: serverWidget.FieldType.INTEGER,  label: 'Can Empa. ODV'  });
         var flpsubcancomp =  sublist.addField({ id: 'custpage_nat_can_comp_odv',  type: serverWidget.FieldType.INTEGER,  label: 'Can Compl. ODV'  });
         var flpsubcanfac =  sublist.addField({ id: 'custpage_nat_can_fac_odv',  type: serverWidget.FieldType.INTEGER, label: 'Can Fac. ODV'  });
         var flpsubcandisp =  sublist.addField({ id: 'custpage_nat_can_disp',  type: serverWidget.FieldType.INTEGER, label: 'Can Disp.'  });
         var flpsubselec = sublist.addField({ id: 'custpage_nat_can_selec',  type: serverWidget.FieldType.INTEGER, label: 'Intro. Cant.'  });

      flpid.updateDisplayType( { displayType: serverWidget.FieldDisplayType.HIDDEN } );
      flpnum.updateDisplayType( { displayType: serverWidget.FieldDisplayType.DISABLED } );
      flpcus.updateDisplayType( { displayType: serverWidget.FieldDisplayType.DISABLED } );
      flprif.updateDisplayType( { displayType: serverWidget.FieldDisplayType.DISABLED } );
      flpserie.updateDisplayType( { displayType: serverWidget.FieldDisplayType.DISABLED } );
      flpdate.updateDisplayType( { displayType: serverWidget.FieldDisplayType.DISABLED } );
      flpcurr.updateDisplayType( { displayType: serverWidget.FieldDisplayType.DISABLED } );
      flpidbadd.updateDisplayType( { displayType: serverWidget.FieldDisplayType.HIDDEN } );
      flpbadd.updateDisplayType( { displayType: serverWidget.FieldDisplayType.DISABLED } );
      flpidsadd.updateDisplayType( { displayType: serverWidget.FieldDisplayType.HIDDEN } );
      flpsadd.updateDisplayType( { displayType: serverWidget.FieldDisplayType.DISABLED } );
      flpsub.updateDisplayType( { displayType: serverWidget.FieldDisplayType.DISABLED } );
      flploc.updateDisplayType( { displayType: serverWidget.FieldDisplayType.DISABLED } );
      flpsubitem.updateDisplayType( { displayType: serverWidget.FieldDisplayType.HIDDEN } );
      flpsubitemd.updateDisplayType( { displayType: serverWidget.FieldDisplayType.DISABLED } );
      flpsubqua.updateDisplayType( { displayType: serverWidget.FieldDisplayType.DISABLED } );
      flpsubcanodv.updateDisplayType( { displayType: serverWidget.FieldDisplayType.DISABLED } );
      flpsubcanrec.updateDisplayType( { displayType: serverWidget.FieldDisplayType.DISABLED } );
      flpsubcanemp.updateDisplayType( { displayType: serverWidget.FieldDisplayType.DISABLED } );
      flpsubcancomp.updateDisplayType( { displayType: serverWidget.FieldDisplayType.DISABLED } );
      flpsubcanfac.updateDisplayType( { displayType: serverWidget.FieldDisplayType.DISABLED } );
      flpsubcandisp.updateDisplayType( { displayType: serverWidget.FieldDisplayType.DISABLED } );
          
      // Poblar las líneas en la sublista
       for (var i = 0; i < lineItems.length; i++) {
    sublist.setSublistValue({ id: 'custpage_item', line: i, value: lineItems[i].item });
    sublist.setSublistValue({ id: 'custpage_item_display', line: i, value: lineItems[i].itemDisplay });
    sublist.setSublistValue({ id: 'custpage_quantity', line: i, value: lineItems[i].quantity});
    sublist.setSublistValue({ id: 'custpage_nat_can_odv', line: i, value: lineItems[i].canodv});
    sublist.setSublistValue({ id: 'custpage_nat_can_rec_odv', line: i, value: lineItems[i].canrec});
    sublist.setSublistValue({ id: 'custpage_nat_can_emp_odv', line: i, value: lineItems[i].canemp});
    sublist.setSublistValue({ id: 'custpage_nat_can_comp_odv', line: i, value: lineItems[i].cancomp});
    sublist.setSublistValue({ id: 'custpage_nat_can_fac_odv', line: i, value: lineItems[i].canfac});
    sublist.setSublistValue({ id: 'custpage_nat_can_disp', line: i, value: lineItems[i].disp});
     }

       form.addSubmitButton( { label: 'Enviar'} );
          // Mostrar el formulario
          context.response.writePage(form);
     }

    function iniciaProceso( context ){}
  
    function buscar(estid) {
      var esti = record.load({ type: record.Type.ESTIMATE, id: estid });
    
    // Obtener datos de la cabecera de la estimación
          var estimateId = esti.getValue('id');
          var tranid = esti.getValue('tranid');
          var idcust = esti.getValue('entity');
          var customer = esti.getText('entity');
          var rif = esti.getValue('custbody_krv_rif_transaction');
          var date = esti.getValue('trandate');
          var serieControl = esti.getValue('custbody_nslv_serienrocontrol');
          var currency = esti.getValue('currency');
          var billAddress = esti.getValue('billaddress');
          var shipAddress = esti.getValue('shipaddress');
          var idbill = esti.getValue('custbody_condicion_2');
          var idship = esti.getValue('custbody_condicion_1');
          var subsidiary = esti.getValue('subsidiary');
          var location = esti.getValue('location');

        // Crear un array para almacenar los datos de las líneas
        var lineItems = [];

        // Obtener el total de líneas en la estimación
        var lineCount = esti.getLineCount({ sublistId: 'item' });

        // Iterar sobre cada línea y obtener los valores
        for (var i = 0; i < lineCount; i++) {
            var igualada = esti.getSublistValue({ sublistId: 'item', fieldId: 'custcol_nat_igualdad', line: i });
            var item = esti.getSublistValue({ sublistId: 'item', fieldId: 'item', line: i });
            var itemDisplay = esti.getSublistText({ sublistId: 'item', fieldId: 'item', line: i });
            var quantity = esti.getSublistValue({ sublistId: 'item', fieldId: 'quantity', line: i }) || 0;
            var canodv = esti.getSublistValue({ sublistId: 'item', fieldId: 'custcol_nat_can_odv', line: i }) || 0;
            var canrec = esti.getSublistValue({ sublistId: 'item', fieldId: 'custcol_nat_can_rec_odv', line: i }) || 0;
            var canemp = esti.getSublistValue({ sublistId: 'item', fieldId: 'custcol_nat_can_emp_odv', line: i }) || 0;
            var cancomp = esti.getSublistValue({ sublistId: 'item', fieldId: 'custcol_nat_can_comp_odv', line: i }) || 0;
            var canfac = esti.getSublistValue({ sublistId: 'item', fieldId: 'custcol_nat_can_fac_odv', line: i }) || 0;
            var disp = quantity-canfac-canodv;
           if (disp <= 0) { disp = 0;}

            // Agregar los datos de la línea al array
            lineItems.push({
                igualada: igualada,
                item: item,
                itemDisplay: itemDisplay,
                quantity: convertToInteger(quantity),
                canodv: convertToInteger(canodv),
                canrec: convertToInteger(canrec),
                canemp: convertToInteger(canemp),
                cancomp: convertToInteger(cancomp),
                canfac: convertToInteger(canfac),
              disp: convertToInteger(disp)
            });
        }
      
        // Crear objeto de resultado con los datos de cabecera y líneas
        var result = {
            estimateId: estimateId,
            tranid: tranid,
            idcust: idcust,
            customer: customer,
            rif: rif,
            date: date,
            serieControl: serieControl,
            currency: currency,
            idbill: idbill,
            billAddress: billAddress,
            idship : idship,
            shipAddress: shipAddress,
            subsidiary: subsidiary,
            location: location,
            lineItems: lineItems
        };
        esti.save();
        // Imprimir en log para verificar los datos
        log.debug({  title: 'Datos de la Estimación', details: result });

      return result;
  }
  function convertToInteger(value) {
    return value.toString();
}

    return {
        onRequest: onRequest
    };
});
