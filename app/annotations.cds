using { materialcreationSrv } from '../srv/service.cds';

annotate materialcreationSrv.Materials with @UI.HeaderInfo: { TypeName: 'Material', TypeNamePlural: 'Materials', Title: { Value: material } };
annotate materialcreationSrv.Materials with {
  ID @UI.Hidden @Common.Text: { $value: material, ![@UI.TextArrangement]: #TextOnly }
};
annotate materialcreationSrv.Materials with @UI.Identification: [{ Value: material }];
annotate materialcreationSrv.Materials with @UI.DataPoint #materialType: {
  Value: materialType,
  Title: 'Material Type',
};
annotate materialcreationSrv.Materials with {
  materialType @title: 'Material Type';
  material @title: 'Material';
  oldMaterial @title: 'Old Material';
  description @title: 'Description';
  materialGroup @title: 'Material Group';
  prodHierarchy @title: 'Production Hierarchy';
  division @title: 'Division';
  baseUnitOfMeasure @title: 'Base Unit of Measure';
  numerator @title: 'Numerator';
  length @title: 'Length';
  width @title: 'Width';
  height @title: 'Height';
  grossWeight @title: 'Gross Weight';
  netWeight @title: 'Net Weight';
  eanUpc @title: 'EAN/UPC';
  eanCategory @title: 'EAN Category';
  deliveringPlant @title: 'Plant';
  minOrderQty @title: 'Minimum Order Quantity';
  roundingProfile @title: 'Rounding Profile';
  materialPriceGroup @title: 'Material Price Group';
  availabilityCheck @title: 'Availability Check';
  serialNoProfile @title: 'Serial Number Profile';
  commodityCode @title: 'Commodity Code';
  countryOfOrigin @title: 'Country of Origin';
  spMatlStatus @title: 'Sp. Material Status';
  abcIndicator @title: 'ABC Indicator';
  mrpType @title: 'MRP Type';
  reorderPoint @title: 'Reorder Point';
  lotSizingProcedure @title: 'Lot Sizing Procedure';
  minimumLotSize @title: 'Minimum Lot Size';
  roundingValue @title: 'Rounding Value';
  procurementType @title: 'Procurement Type';
  plannedDeliveryTime @title: 'Planned Delivery Time';
  safetyStock @title: 'Safety Stock';
  prodnSupervisor @title: 'Production Supervisor';
  prodSchedProfile @title: 'Production Schedule Profile';
  inhseProdTime @title: 'In-house Production Time';
  valuationClass @title: 'Valuation Class';
  periodicUnitPrice @title: 'Periodic Unit Price';
  deleteindicator @title: 'Deletion indicator';
  createdAt @title: 'Created At';
  createdBy @title: 'Created By';
  modifiedAt @title: 'Modified At';
  modifiedBy @title: 'Modified By'
};

annotate materialcreationSrv.Materials with @UI.LineItem: [
 { $Type: 'UI.DataField', Value: materialType },
 { $Type: 'UI.DataField', Value: material },
 { $Type: 'UI.DataField', Value: oldMaterial },
 { $Type: 'UI.DataField', Value: description },
 { $Type: 'UI.DataField', Value: materialGroup },
 { $Type: 'UI.DataField', Value: prodHierarchy },
 { $Type: 'UI.DataField', Value: division },
 { $Type: 'UI.DataField', Value: baseUnitOfMeasure },
 { $Type: 'UI.DataField', Value: numerator },
 { $Type: 'UI.DataField', Value: length },
 { $Type: 'UI.DataField', Value: width },
 { $Type: 'UI.DataField', Value: height },
 { $Type: 'UI.DataField', Value: grossWeight },
 { $Type: 'UI.DataField', Value: netWeight },
 { $Type: 'UI.DataField', Value: eanUpc },
 { $Type: 'UI.DataField', Value: eanCategory },
 { $Type: 'UI.DataField', Value: deliveringPlant },
 { $Type: 'UI.DataField', Value: minOrderQty },
 { $Type: 'UI.DataField', Value: roundingProfile },
 { $Type: 'UI.DataField', Value: materialPriceGroup },
 { $Type: 'UI.DataField', Value: availabilityCheck },
 { $Type: 'UI.DataField', Value: serialNoProfile },
 { $Type: 'UI.DataField', Value: commodityCode },
 { $Type: 'UI.DataField', Value: countryOfOrigin },
 { $Type: 'UI.DataField', Value: spMatlStatus },
 { $Type: 'UI.DataField', Value: abcIndicator },
 { $Type: 'UI.DataField', Value: mrpType },
 { $Type: 'UI.DataField', Value: reorderPoint },
 { $Type: 'UI.DataField', Value: lotSizingProcedure },
 { $Type: 'UI.DataField', Value: minimumLotSize },
 { $Type: 'UI.DataField', Value: roundingValue },
 { $Type: 'UI.DataField', Value: procurementType },
 { $Type: 'UI.DataField', Value: plannedDeliveryTime },
 { $Type: 'UI.DataField', Value: safetyStock },
 { $Type: 'UI.DataField', Value: prodnSupervisor },
 { $Type: 'UI.DataField', Value: prodSchedProfile },
 { $Type: 'UI.DataField', Value: inhseProdTime },
 { $Type: 'UI.DataField', Value: valuationClass },
 { $Type: 'UI.DataField', Value: periodicUnitPrice },
 { $Type: 'UI.DataField', Value: deleteindicator }
];

annotate materialcreationSrv.Materials with @UI.FieldGroup #Main: {
  $Type: 'UI.FieldGroupType', Data: [
 { $Type: 'UI.DataField', Value: materialType },
 { $Type: 'UI.DataField', Value: material },
 { $Type: 'UI.DataField', Value: oldMaterial },
 { $Type: 'UI.DataField', Value: description },
 { $Type: 'UI.DataField', Value: materialGroup },
 { $Type: 'UI.DataField', Value: prodHierarchy },
 { $Type: 'UI.DataField', Value: division },
 { $Type: 'UI.DataField', Value: baseUnitOfMeasure },
 { $Type: 'UI.DataField', Value: numerator },
 { $Type: 'UI.DataField', Value: length },
 { $Type: 'UI.DataField', Value: width },
 { $Type: 'UI.DataField', Value: height },
 { $Type: 'UI.DataField', Value: grossWeight },
 { $Type: 'UI.DataField', Value: netWeight },
 { $Type: 'UI.DataField', Value: eanUpc },
 { $Type: 'UI.DataField', Value: eanCategory },
 { $Type: 'UI.DataField', Value: deliveringPlant },
 { $Type: 'UI.DataField', Value: minOrderQty },
 { $Type: 'UI.DataField', Value: roundingProfile },
 { $Type: 'UI.DataField', Value: materialPriceGroup },
 { $Type: 'UI.DataField', Value: availabilityCheck },
 { $Type: 'UI.DataField', Value: serialNoProfile },
 { $Type: 'UI.DataField', Value: commodityCode },
 { $Type: 'UI.DataField', Value: countryOfOrigin },
 { $Type: 'UI.DataField', Value: spMatlStatus },
 { $Type: 'UI.DataField', Value: abcIndicator },
 { $Type: 'UI.DataField', Value: mrpType },
 { $Type: 'UI.DataField', Value: reorderPoint },
 { $Type: 'UI.DataField', Value: lotSizingProcedure },
 { $Type: 'UI.DataField', Value: minimumLotSize },
 { $Type: 'UI.DataField', Value: roundingValue },
 { $Type: 'UI.DataField', Value: procurementType },
 { $Type: 'UI.DataField', Value: plannedDeliveryTime },
 { $Type: 'UI.DataField', Value: safetyStock },
 { $Type: 'UI.DataField', Value: prodnSupervisor },
 { $Type: 'UI.DataField', Value: prodSchedProfile },
 { $Type: 'UI.DataField', Value: inhseProdTime },
 { $Type: 'UI.DataField', Value: valuationClass },
 { $Type: 'UI.DataField', Value: periodicUnitPrice },
 { $Type: 'UI.DataField', Value: deleteindicator },
 { $Type: 'UI.DataField', Value: createdAt },
 { $Type: 'UI.DataField', Value: createdBy },
 { $Type: 'UI.DataField', Value: modifiedAt },
 { $Type: 'UI.DataField', Value: modifiedBy }
  ]
};

annotate materialcreationSrv.Materials with @UI.HeaderFacets: [
 { $Type : 'UI.ReferenceFacet', Target : '@UI.DataPoint#materialType' }
];

annotate materialcreationSrv.Materials with @UI.Facets: [
  { $Type: 'UI.ReferenceFacet', ID: 'Main', Label: 'General Information', Target: '@UI.FieldGroup#Main' }
];

annotate materialcreationSrv.Materials with @UI.SelectionFields: [
  material
];



