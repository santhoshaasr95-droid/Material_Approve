sap.ui.define([
    "sap/fe/test/JourneyRunner",
	"project1/test/integration/pages/MaterialsList",
	"project1/test/integration/pages/MaterialsObjectPage"
], function (JourneyRunner, MaterialsList, MaterialsObjectPage) {
    'use strict';

    var runner = new JourneyRunner({
        launchUrl: sap.ui.require.toUrl('project1') + '/test/flp.html#app-preview',
        pages: {
			onTheMaterialsList: MaterialsList,
			onTheMaterialsObjectPage: MaterialsObjectPage
        },
        async: true
    });

    return runner;
});

