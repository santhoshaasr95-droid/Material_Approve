using materialcreationSrv as service from '../../srv/service';
using from '../annotations';

annotate service.Materials with @(
    UI.LineItem : [
        {
            $Type : 'UI.DataField',
            Value : material,
            @UI.Importance : #High,
        },
        {
            $Type : 'UI.DataField',
            Value : materialType,
            @UI.Importance : #High,
        },
        // {
        //     $Type : 'UI.DataField',
        //     Value : oldMaterial,
        // },
        {
            $Type : 'UI.DataField',
            Value : description,
            @UI.Importance : #High,
        },
        {
            $Type : 'UI.DataField',
            Value : materialGroup,
        },
        {
            $Type : 'UI.DataField',
            Value : prodHierarchy,
        },
        {
            $Type : 'UI.DataField',
            Value : division,
            // @UI.Importance : #High,
        },
        {
            $Type : 'UI.DataField',
            Value : baseUnitOfMeasure,
        },
        {
            $Type : 'UI.DataField',
            Value : numerator,
        },
        {
            $Type : 'UI.DataField',
            Value : length,
        },
        {
            $Type : 'UI.DataField',
            Value : width,
        },
        {
            $Type : 'UI.DataField',
            Value : height,
        },
        {
            $Type : 'UI.DataField',
            Value : grossWeight,
        },
        {
            $Type : 'UI.DataField',
            Value : netWeight,
        },
        {
            $Type : 'UI.DataField',
            Value : eanUpc,
        },
        {
            $Type : 'UI.DataField',
            Value : eanCategory,
        },
        {
            $Type : 'UI.DataField',
            Value : deliveringPlant,
            @UI.Importance : #High,
        },
        {
            $Type : 'UI.DataField',
            Value : minOrderQty,
        },
        {
            $Type : 'UI.DataField',
            Value : roundingProfile,
        },
        {
            $Type : 'UI.DataField',
            Value : materialPriceGroup,
        },
        {
            $Type : 'UI.DataField',
            Value : availabilityCheck,
        },
        {
            $Type : 'UI.DataField',
            Value : serialNoProfile,
        },
        {
            $Type : 'UI.DataField',
            Value : commodityCode,
        },
        {
            $Type : 'UI.DataField',
            Value : countryOfOrigin,
        },
        {
            $Type : 'UI.DataField',
            Value : spMatlStatus,
        },
        {
            $Type : 'UI.DataField',
            Value : abcIndicator,
        },
        {
            $Type : 'UI.DataField',
            Value : mrpType,
        },
        {
            $Type : 'UI.DataField',
            Value : reorderPoint,
        },
        {
            $Type : 'UI.DataField',
            Value : lotSizingProcedure,
        },
        {
            $Type : 'UI.DataField',
            Value : minimumLotSize,
        },
        {
            $Type : 'UI.DataField',
            Value : roundingValue,
        },
        {
            $Type : 'UI.DataField',
            Value : procurementType,
        },
        {
            $Type : 'UI.DataField',
            Value : plannedDeliveryTime,
        },
        {
            $Type : 'UI.DataField',
            Value : safetyStock,
        },
        {
            $Type : 'UI.DataField',
            Value : prodnSupervisor,
        },
        {
            $Type : 'UI.DataField',
            Value : prodSchedProfile,
        },
        {
            $Type : 'UI.DataField',
            Value : inhseProdTime,
        },
        {
            $Type : 'UI.DataField',
            Value : valuationClass,
        },
        {
            $Type : 'UI.DataField',
            Value : periodicUnitPrice,
        },
         {
            $Type : 'UI.DataField',
            Value : deleteindicator,
            @UI.Importance : #High,
        },
    ],
    UI.PresentationVariant: {
    Visualizations: ['@UI.LineItem'],
    SortOrder: [
        {
            Property: material,
            Descending: false
        }
    ]
}
);

annotate service.Materials with {
    material @(
        Common.FieldControl : #Mandatory,
        Common.ExternalID : material,
    )
};



