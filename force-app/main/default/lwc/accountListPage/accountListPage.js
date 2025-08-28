import { LightningElement, track, wire,api } from 'lwc';
import { NavigationMixin } from 'lightning/navigation';
import getPartners from '@salesforce/apex/PartnersController.getPartners';
import { refreshApex } from '@salesforce/apex';

export default class AccountListPage extends NavigationMixin(LightningElement) {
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
                tierClass: this.getTierClass(partner.Partner_Tier__c),
                statusClass: this.getStatusClass(partner.Partner_Status__c)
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
        if (tier === 'Premium') return 'tier-premium';
        if (tier === 'Standard') return 'tier-standard';
        return 'tier-basic';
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
                objectApiName: 'Account',
                actionName: 'new'
            }
        });
    }

    handleRefresh() {
        this.isLoading = true;
        return refreshApex(this.wiredPartnersResult);
    }
}