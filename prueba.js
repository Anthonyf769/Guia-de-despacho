/**
 * @NApiVersion 2.x
 * @NScriptType MapReduceScript
 */
define(['N/search', 'N/log', 'N/record'], function(search, log, record ) {

    function getInputData() {
       var estimateIds = [];
        var estimateSearch = search.create({
            type: search.Type.ESTIMATE,
            filters: [
                ['trandate', 'onorafter', '01/10/2024'],
                'AND',
                ['mainline', 'is', 'T'],
                'AND',
                /*['entitystatus', 'noneof', ['13', '14']],
               'AND',*/
                ['subsidiary', 'anyof', '7'],
               'AND',
              ['custbody_nat_igualdad', 'is', 'F']
            ],
            columns: ['internalid']
        });

        var pagedResults = estimateSearch.runPaged({pageSize: 1000});
        pagedResults.pageRanges.forEach(function(pageRange) {
            var page = pagedResults.fetch({index: pageRange.index});
            page.data.forEach(function(result) {
                estimateIds.push(result.getValue('internalid'));
            });
        });

        //log.debug('Can. EST', estimateIds.length);
        //log.debug('IDs Est', estimateIds);
        var relatedSalesOrders = ODV(estimateIds);
        //log.debug('relatedSalesOrders', relatedSalesOrders.length);
        var unifi = unifacrestodv(relatedSalesOrders); 
        log.debug('unifi', unifi.length);
        log.debug('unifi', unifi);
        try {
        for (var i = 0; i < unifi.length; i++) {
        var SOids = unifi[i].id_odv.split(','); // Dividir los IDs separados por comas
        var ESTid = unifi[i].id_estima;
         for (var j = 0; j < SOids.length; j++) {  
           var sub = ODVItems(SOids[j]);
           //log.debug('sub', sub);
           var act =  Actualizaest(ESTid, sub);
        }}
        }catch( e ){ log.debug( 'ERROR map ', e ); }
      
        return sub;
    }

    function map(context) {  
     
    }

    function reduce(context) {
        // Aquí puedes implementar cualquier lógica adicional para procesar los datos agrupados
        
    }

    function summarize(summary) {
        log.audit('Proceso Finalizado', 'El script Map/Reduce ha terminado.');
    }

    function ODV(estimateIds) {
        var relatedSalesOrders = [];

        estimateIds.forEach(function(estimateId) {
            var estimationRecord = record.load({ type: record.Type.ESTIMATE, id: estimateId });
            var lineCount = estimationRecord.getLineCount({ sublistId: 'links' });

            for (var i = 0; i < lineCount; i++) {
                var relatedDocType = estimationRecord.getSublistValue({ sublistId: 'links', fieldId: 'type', line: i });
                if (relatedDocType === 'Orden de venta' ||  relatedDocType === 'Sales Order') {
                    var relatedDocId = estimationRecord.getSublistValue({ sublistId: 'links', fieldId: 'id', line: i });

                    relatedSalesOrders.push({
                        id_estima: estimateId,
                        id_odv: relatedDocId });
                }
            }
        });
        return relatedSalesOrders;
    }

    function ODVItems(SOid) {
        var soIds = SOid.split(','); // Dividir la cadena SOid por comas en un array
        var sublista = [];

        // Objeto para almacenar los totales de cada ítem
        var itemTotals = {};

        soIds.forEach(function(id) {
            var salesOrderRecord = record.load({ type: record.Type.SALES_ORDER, id: id.trim()  });

            var itemCount = salesOrderRecord.getLineCount({ sublistId: 'item' });

            for (var i = 0; i < itemCount; i++) {
                var itemType = salesOrderRecord.getSublistValue({ sublistId: 'item', fieldId: 'itemtype', line: i });
                if (itemType === 'Discount') { continue; }

                var itemId = salesOrderRecord.getSublistValue({ sublistId: 'item', fieldId: 'item', line: i });
                var quantity = salesOrderRecord.getSublistValue({ sublistId: 'item', fieldId: 'quantity', line: i }) || 0;
                var quantitypicked = salesOrderRecord.getSublistValue({ sublistId: 'item', fieldId: 'quantitypicked', line: i }) || 0;
                var quantitypacked = salesOrderRecord.getSublistValue({ sublistId: 'item', fieldId: 'quantitypacked', line: i }) || 0;
                var quantityFulfilled = salesOrderRecord.getSublistValue({ sublistId: 'item', fieldId: 'quantityfulfilled', line: i }) || 0;
                var quantityBilled = salesOrderRecord.getSublistValue({ sublistId: 'item', fieldId: 'quantitybilled', line: i }) || 0;

                // Sumar las cantidades en el objeto itemTotals
                if (!itemTotals[itemId]) {
                    itemTotals[itemId] = {
                        cant: 0,
                        canrec: 0,
                        canemp: 0,
                        cancomp: 0,
                        canfac: 0
                    };
                }

                itemTotals[itemId].cant += parseFloat(quantity);
                itemTotals[itemId].canrec += parseFloat(quantitypicked);
                itemTotals[itemId].canemp += parseFloat(quantitypacked);
                itemTotals[itemId].cancomp += parseFloat(quantityFulfilled);
                itemTotals[itemId].canfac += parseFloat(quantityBilled);
            }
        });

        // Convertir el objeto itemTotals en un array sublista
        for (var itemId in itemTotals) {
            if (itemTotals.hasOwnProperty(itemId)) {
                sublista.push({
                    id: itemId,
                    cant: itemTotals[itemId].cant,
                    canrec: itemTotals[itemId].canrec,
                    canemp: itemTotals[itemId].canemp,
                    cancomp: itemTotals[itemId].cancomp,
                    canfac: itemTotals[itemId].canfac
                });
            }
        }

        return sublista;
    }

    function Actualizaest(ESTid, sublista) {
     try {
       var estimateRecord = record.load({ type: record.Type.ESTIMATE, id: ESTid });
       var itemCount = estimateRecord.getLineCount({ sublistId: 'item' });
      
       for (var i = 0; i < itemCount; i++) {
        var itemId = estimateRecord.getSublistValue({  sublistId: 'item', fieldId: 'item', line: i });
        var quantity = estimateRecord.getSublistValue({ sublistId: 'item', fieldId: 'quantity', line: i });
         for (var j = 0; j < sublista.length; j++) {
         if (itemId == sublista[j].id) {
            // Establecer los nuevos valores en los campos personalizados
         estimateRecord.setSublistValue({ sublistId: 'item', fieldId: 'custcol_nat_can_odv',  line: i,  value: sublista[j].cant });
         estimateRecord.setSublistValue({ sublistId: 'item', fieldId: 'custcol_nat_can_rec_odv', line: i, value: sublista[j].canrec });
         estimateRecord.setSublistValue({ sublistId: 'item', fieldId: 'custcol_nat_can_emp_odv', line: i, value: sublista[j].canemp });
         estimateRecord.setSublistValue({ sublistId: 'item', fieldId: 'custcol_nat_can_comp_odv', line: i, value: sublista[j].cancomp });
         estimateRecord.setSublistValue({ sublistId: 'item', fieldId: 'custcol_nat_can_fac_odv', line: i, value: sublista[j].canfac });
         // Validar si quantity es igual a sublista[j].canfac
          var isEqual = (quantity == sublista[j].canfac);
          // Establecer el campo personalizado custcol_nat_igualdad en la sublista
          estimateRecord.setSublistValue({ sublistId: 'item', fieldId: 'custcol_nat_igualdad', line: i, value: isEqual  });
          break;   //Salir del bucle interno si se encuentra una coincidencia
          }
        }
     } 
        estimateRecord.save();
        var booleanArray = obtenerTorF(ESTid);
        //log.debug('booleanArray', booleanArray);  
      log.debug('Act EST', 'ID est: ' + ESTid);
     } catch (e) { log.error('Error Actualizando Estimación', e.message); }
    }

   function unifacrestodv(relatedSalesOrders) {
    var unifiedArray = [];
    var currentEstimate = null;

    for (var i = 0; i < relatedSalesOrders.length; i++) {
        var currentItem = relatedSalesOrders[i];

        if (currentEstimate && currentEstimate.id_estima === currentItem.id_estima) {
            currentEstimate.id_odv += "," + currentItem.id_odv;
        } else {
           if (currentEstimate) {  unifiedArray.push(currentEstimate); }
            currentEstimate = {
                id_estima: currentItem.id_estima,
                id_odv: currentItem.id_odv };
        }
    }

     if (currentEstimate) { unifiedArray.push(currentEstimate); }

    return unifiedArray;
   }

   function obtenerTorF(ESTid) {
     try {
       var estimateRecord2 = record.load({ type: record.Type.ESTIMATE, id: ESTid });
       var itemCount = estimateRecord2.getLineCount({ sublistId: 'item' });
       var booleanArray = [];
        for (var i = 0; i < itemCount; i++) {
         var isEqual = estimateRecord2.getSublistValue({  sublistId: 'item', fieldId: 'custcol_nat_igualdad', line: i });
         booleanArray.push(isEqual);
       }
       //log.debug('obtenerTorF booleanArray', booleanArray);
       // Verificar si todos los valores en el array booleano son true
      var allTrue = booleanArray.every(function(value) { return value; });
      //log.debug('allTrue', allTrue);
        // Establecer el valor del campo custbody_nat_igualdad
      estimateRecord2.setValue({ fieldId: 'custbody_nat_igualdad', value: allTrue });
      estimateRecord2.save();
       return booleanArray;
      } catch (e) { log.error('obtenerTorF', e.message); }
    }

    return {
        getInputData: getInputData,
        map: map,
        reduce: reduce,
        summarize: summarize
    };
});
