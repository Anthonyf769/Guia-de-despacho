/**
- Script name: krv_ue_sumary_pesos
- Name: KRV | SUMARIZAR CANTIDADES TOTALES DE PESOS
- ScriptId: 
- Description: Sumariza totales de peso de las lineas
- Author: AF
- Language: Javascript
- Fecha: 27-09-2022
*/

/**
 * @NApiVersion 2.x
 * @NScriptType UserEventScript
 * @NModuleScope Public
 */

define( [ 'N/record', 'N/search', 'N/format', 'N/error' ], function( record, search, format, error ) {
    
    var handler = {};

    function getInventoryNumbers( idRecord ) {

        var results = [];

        try {
            if( !idRecord ) {
                throw error.create( { name: 'NO_RECORD_ID', message: 'No se tiene un internalid para el registro actual' } );
            }

            var filters = [
                [ 'internalid', 'anyof', idRecord ],
                'and',
                [ 'mainline', 'is', 'F' ],
                'and',
                [ 'itemnumber.item', 'noneof', '@NONE@' ]
            ];

            var columns = [
                search.createColumn( { name: 'line' } ),
                search.createColumn( { name: 'item' } ),
                search.createColumn( { name: 'custcol_krv_peso_neto_total' }),
                search.createColumn( { name: 'custcol_krv_peesobruto_total' }),
                search.createColumn( { name: 'inventorynumber', join: 'itemNumber' } ),
                search.createColumn( { name: 'expirationdate', join: 'itemNumber' } ),
                search.createColumn( { name: 'serialnumberquantity'} )
            ];

            var objSearch = search.create( { type: 'transaction', filters: filters, columns: columns } );

            var pages = objSearch.runPaged( { pageSize: 1000 } );
            

            pages.pageRanges.forEach( function ( page ) {
                var actualPage = pages.fetch( { index: page.index } );

                actualPage.data.forEach( function ( row ) {
                    results.push( {
                        line: row.getValue( { name: 'line' } ) || 0,
                        item: row.getValue( { name: 'item' } ) || 0,
                        quantityPN: row.getValue( { name: 'custcol_krv_peso_neto_total' }),
                        quantityPB: row.getValue( { name: 'custcol_krv_peesobruto_total' }),
                        inventorynumber: row.getValue( { name: 'inventorynumber', join: 'itemNumber' } ),
                        expirationdate: row.getValue( { name: 'expirationdate', join: 'itemNumber'}),
                        inventoryQuantity: row.getValue( { name: 'serialnumberquantity' })
                    } );
                } );
            } );
        } catch( e ) {
            log.error( e.name, e.message );
        }

        return results;
    }

    function getImportData( results, inv_item, inv_line ) {
        var fechaPed = '';
        var invNum = '';
        var objData = {};

        for( var i = 0; i < results.length; i++ ) {
            var item = results[i].item;
            var line = results[i].line;
            if( inv_item == item && inv_line == line ) {
                var expDate = results[i].expirationdate;
                
                var inventorynumber = results[i].inventorynumber;
                var invNumQtty = parseInt(results[i].inventoryQuantity) * -1;

                if( inventorynumber ) {
                    if( invNum ){
                        invNum += invNumQtty
                    }else{
                        invNum = invNumQtty
                    }
                }

                if( expDate ) {
                    if( fechaPed ){
                        fechaPed += ', ' + expDate;
                    }else{
                        fechaPed = expDate;
                    }
                }
                
            }
        }
        if( invNum ) {
            objData.invNum = invNum;
        }
        if( fechaPed ) {
            objData.fechaPed = fechaPed;
        }
       
        log.debug( 'seraaaa', invNumQtty );
        return objData;
    }


    handler.afterSubmit = function( context ) {
        try {
            if( context.type != 'create' && context.type != 'edit' ) {
                return;
            }
            var recType = context.newRecord.type;
            var recId = context.newRecord.id;
            log.debug( 'afterSubmit', 'RectType: ' + recType + ', RecId: ' + recId );
            var PNQtty =  0;
            var PBQtty =  0;
          
            //Como en la orden de venta no hay detalle de inventario pero sí se debe sumar la cantidad
            //se hace esta validación y se ejecuta la instrucción
            if(recType == 'salesorder'){
                var newRecord = record.load( { type: recType, id: recId, isDynamic: false } );
                for( var i = 0; i < newRecord.getLineCount( 'item' ); i++ ) {
                  var canline = newRecord.getSublistValue( { sublistId: 'item', fieldId: 'quantity', line: i}) || 0;
                        log.debug('can',canline )
                        var pbline = newRecord.getSublistValue( { sublistId:'item', fieldId: 'custcol_krv_pesobruto', line: i }) || 0;
                        var pnline  = newRecord.getSublistValue( { sublistId:'item', fieldId: 'custcol_krv_peso_neto', line: i }) || 0;
                      
                        var res1 = canline*pbline;
                        log.debug('pbline',res1 )
                       
                        var res2 = canline*pnline;
                        log.debug('pnline',res2 )
                        newRecord.setSublistValue( { sublistId: 'item', fieldId: 'custcol_krv_peesobruto_total', line: i, value: res1 } );
                        newRecord.setSublistValue( { sublistId: 'item', fieldId: 'custcol_krv_peso_neto_total', line: i, value: res2 } );
                  
                    PNQtty += newRecord.getSublistValue( { sublistId:'item', fieldId: 'custcol_krv_peso_neto_total', line: i }) || 0;
                    PBQtty += newRecord.getSublistValue( { sublistId:'item', fieldId: 'custcol_krv_peesobruto_total', line: i }) || 0;
                   
                }
                for( var j = 0; j < newRecord.getLineCount( 'item' ); j++ ) {
                    PNQtty += newRecord.getSublistValue( { sublistId:'item', fieldId: 'custcol_krv_peso_neto_total', line: i }) || 0;
                    PBQtty += newRecord.getSublistValue( { sublistId:'item', fieldId: 'custcol_krv_peesobruto_total', line: i }) || 0;
                   
                }
                newRecord.setValue( { fieldId: 'custbody_krv_total_pesoneto', value: PNQtty } );
                newRecord.setValue( { fieldId: 'custbody_krv_total_pesobruto', value: PBQtty } );
               
                newRecord.save( { enableSourcing: true, ignoreMandatoryFields: true } );
            }
  
            var inventoryResults = getInventoryNumbers( recId );
            log.debug( 'afterSubmit','inventoryResults' + JSON.stringify(inventoryResults) );
            if( inventoryResults.length == 0 ) {
                return;
            }

            var newRecord = record.load( { type: recType, id: recId, isDynamic: false } );

            var saveRecord = false;
            for( var i = 0; i < newRecord.getLineCount( 'item' ); i++ ) {
                var invDetail = newRecord.getSublistValue( {sublistId: 'item',fieldId: 'inventorydetail', line: i } ) || '';
               
                
                //Se incluyen descuentos itemtype:"Discount"
                if( !invDetail ||  newRecord.getSublistValue( {sublistId: 'item',fieldId: 'itemtype', line: i } ) == 'Discount' ) {
                    continue;
                }

                var item = newRecord.getSublistValue( {sublistId: 'item',fieldId: 'item', line: i } );
                var line = newRecord.getSublistValue( {sublistId: 'item',fieldId: 'line', line: i } );

                var objData = getImportData( inventoryResults, item, line );
                log.debug( 'afterSubmit', 'objData: ' + JSON.stringify(objData) );

                if( objData ) {
                    if( objData.hasOwnProperty( 'invNum' ) ) {
                        log.debug( 'afterSubmit','Inventory Detail ' + line + ': ' + objData.invNum );
                        newRecord.setSublistValue( { sublistId: 'item', fieldId: 'custcol_krv_quantity_conver', line: i, value: objData.invNum } );
                        var canline = newRecord.getSublistValue( { sublistId: 'item', fieldId: 'quantity', line: i}) || 0;
                        log.debug('can',canline )
                        var pbline = newRecord.getSublistValue( { sublistId:'item', fieldId: 'custcol_krv_pesobruto', line: i }) || 0;
                        var pnline  = newRecord.getSublistValue( { sublistId:'item', fieldId: 'custcol_krv_peso_neto', line: i }) || 0;
                      
                        var res1 = canline*pbline;
                        log.debug('pbline',res1 )
                       
                        var res2 = canline*pnline;
                        log.debug('pnline',res2 )
                        newRecord.setSublistValue( { sublistId: 'item', fieldId: 'custcol_krv_peesobruto_total', line: i, value: res1 } );
                        newRecord.setSublistValue( { sublistId: 'item', fieldId: 'custcol_krv_peso_neto_total', line: i, value: res2 } );

                        saveRecord = true;
                    }
                    if( objData.hasOwnProperty( 'fechaPed' ) ) {
                        log.debug( 'afterSubmit', 'Fecha inventory ' + line + ': ' + objData.fechaPed );
                        newRecord.setSublistValue( { sublistId: 'item', fieldId: 'custcol_krv_fechavenclotedet', line: i, value: objData.fechaPed } );
                        saveRecord = true;
                    }
                    
                }
                //itemQtty += newRecord.getSublistValue( { sublistId:'item', fieldId: 'quantity', line: i });
            }
           
            
           
            //sumary PB y PN
            for( var i = 0; i < newRecord.getLineCount( 'item' ); i++ ) {
                var invDetail = newRecord.getSublistValue( {sublistId: 'item',fieldId: 'inventorydetail', line: i } ) || '';
                PBQtty += newRecord.getSublistValue( { sublistId:'item', fieldId: 'custcol_krv_peesobruto_total', line: i }) || 0;
                PNQtty += newRecord.getSublistValue( { sublistId:'item', fieldId: 'custcol_krv_peso_neto_total', line: i }) || 0;
                //Se incluyen descuentos itemtype:"Discount"
                if( !invDetail ||  newRecord.getSublistValue( {sublistId: 'item',fieldId: 'itemtype', line: i } ) == 'Discount' ) {
                    continue;
                }

               
            }
            newRecord.setValue( { fieldId: 'custbody_krv_total_pesoneto', value: PBQtty } );
            newRecord.setValue( { fieldId: 'custbody_krv_total_pesobruto', value: PNQtty } );
            log.debug('valor pesoN',PNQtty )
            log.debug('valor pesoB',PBQtty )
             //fin PB
            if( saveRecord ) {
                newRecord.save( { enableSourcing: true, ignoreMandatoryFields: true } );
            }
        } catch( e ) {
            log.error( e.name, e );
        }
    };

    return handler;
} );