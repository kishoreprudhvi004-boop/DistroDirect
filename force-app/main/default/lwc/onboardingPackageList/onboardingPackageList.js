import { LightningElement, track, wire,api } from 'lwc';
import { NavigationMixin } from 'lightning/navigation';
import getPartners from '@salesforce/apex/OnboardingAppPage.getOnboardingPackages';
import { refreshApex } from '@salesforce/apex';

export default class onboardingPackageList extends NavigationMixin(LightningElement) {
    @track partners = [];
    @track isLoading = true;
    wiredPartnersResult;

    @wire(getPartners)
    wiredPartners(result) {
        this.wiredPartnersResult = result;
        if (result.data) {
            this.partners = result.data.map(partner => ({
                ...partner,
                healthScoreClass: this.getHealthScoreClass(partner.Health_Score__c),
                RiskClass: this.getRiskClass(partner.Risk_Level__c),
                tierClass: this.getTierClass(partner.Tier__c),
                statusClass: this.getStatusClass(partner.Partner_Status__c),
                formattedGoLiveDate: this.formatDate(partner.Target_Go_Live_Date__c)
            }));
            this.isLoading = false;
        } else if (result.error) {
            console.error('Error loading partners:', result.error);
            this.isLoading = false;
        }
    }

    get activePartnersCount() {
        return this.partners.length;
    }

    getHealthScoreClass(score) {
        if (score >= 80) return 'health-score-good';
        if (score >= 60) return 'health-score-warning';
        return 'health-score-danger';
    }

    getTierClass(tier) {
        //return tier === 'PREMIUM' ? 'tier-premium' : 'tier-standard';
        if(tier === 'Premium') return 'tier-premium';
        if(tier === 'Standard') return 'tier-standard';
        if (tier === 'Top') return 'tier-Top';
        if (tier === 'Mid') return 'tier-Mid';
        if (tier === 'Emerging') return 'tier-Emerging';
         
        return 'tier-basic';
    }
    getRiskClass(risk) {
        if (risk === 'High') return 'health-score-danger';
        if (risk === 'Medium') return 'health-score-warning';
        if (risk === 'Low') return 'health-score-good';
        return 'risk-none';
    }

    getStatusClass(status) {
        if (status === 'Active') return 'status-active';
        if (status === 'At Risk') return 'status-risk';
        if (status === 'Prospect') return 'status-prospect';
        if (status === 'Churned') return 'status-churned';
        return 'status-inactive';
    }

    formatDate(dateValue) {
        if (!dateValue) return '';
        const date = new Date(dateValue);
        return date.toLocaleDateString('en-US', { 
            year: 'numeric', 
            month: 'short', 
            day: 'numeric' 
        });
    }

    openAccountRecord(event) {
        const recordId = event.target.dataset.id;
        this[NavigationMixin.Navigate]({
            type: 'standard__recordPage',
            attributes: {
                recordId: recordId,
                objectApiName: 'Opportunity',
                actionName: 'view'
            }
        });
    }

    handleNewPartner() {
        this[NavigationMixin.Navigate]({
            type: 'standard__objectPage',
            attributes: {
                objectApiName: 'Onboarding_Package__c',
                actionName: 'new'
            }
        });
    }

    handleRefresh() {
        this.isLoading = true;
        return refreshApex(this.wiredPartnersResult);
    }
}